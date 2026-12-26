import {
  type Comment,
  type CommentPage,
  draftKey,
  readComments,
} from './comments.ts'

export type Draft = {
  path: string
  text: string
  parentId?: string
  page: number
}
export type Restored = {
  text: string
  target: { rootId: string; item: Comment } | 'new' | 'missing'
  reason: string | null
}

export function discardDraft() {
  try {
    sessionStorage.removeItem(draftKey)
  } catch {
    /* 浏览器已禁用存储。 */
  }
}

export function saveDraft(draft: Draft) {
  const value = {
    ...draft,
    pathname: location.pathname,
    expires: Date.now() + 10 * 60_000,
  }
  sessionStorage.setItem(draftKey, JSON.stringify(value))
}

function pending(path: string) {
  try {
    const value = sessionStorage.getItem(draftKey)
    if (!value) return
    const draft = JSON.parse(value)
    if (
      location.hash === '#comments' &&
      draft.pathname === location.pathname &&
      draft.path === path &&
      draft.expires > Date.now() &&
      typeof draft.text === 'string' &&
      Number.isSafeInteger(draft.page) &&
      draft.page > 0 &&
      (draft.parentId === undefined ||
        (typeof draft.parentId === 'string' &&
          /^[1-9]\d*$/.test(draft.parentId)))
    )
      return draft as Draft
    discardDraft()
  } catch {
    discardDraft()
  }
}

function findParent(page: CommentPage, id: string) {
  for (const group of page.items) {
    const item =
      group.id === id ? group : group.replies.find((reply) => reply.id === id)
    if (item) return { rootId: group.id, item }
  }
}

// 只在 GitHub 跳转回来时补读原页。主评论位置可能因新留言向后移动一页。
export async function restore(
  path: string,
  initial: CommentPage,
  signal: AbortSignal,
) {
  const draft = pending(path)
  if (!draft) return { initial }
  const { text, parentId } = draft
  let page = initial
  let target = parentId ? findParent(page, parentId) : undefined
  const ids = new Set(page.items.map((item) => item.id))
  while (
    parentId &&
    !target &&
    page.page < Math.min(page.totalPages, draft.page + 1)
  ) {
    const next = await readComments(path, page.page + 1, signal)
    if (next.page !== page.page + 1) break
    target = findParent(next, parentId)
    page = {
      ...next,
      items: [...page.items, ...next.items.filter((item) => !ids.has(item.id))],
    }
    for (const item of next.items) ids.add(item.id)
  }
  if (signal.aborted) return { initial }
  const url = new URL(location.href)
  const reason = url.searchParams.get('commentAuth')
  if (reason) {
    url.searchParams.delete('commentAuth')
    history.replaceState(history.state, '', url)
  }
  discardDraft()
  const restored: Restored = {
    text,
    reason,
    target: target ?? (parentId ? 'missing' : 'new'),
  }
  return { initial: page, restored }
}
