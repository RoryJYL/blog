import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { Check, ChevronDown, ChevronUp, Reply } from 'lucide-react'
import type { Restored } from '@/lib/comment-draft'
import {
  type Comment,
  type CommentPage,
  type Discussion,
  displayName,
  endpoint,
  readComments,
  type Session,
  type Submission,
} from '@/lib/comments'
import { cn } from '@/lib/tailwind-utils'
import type { EditorProps } from './composer'
import { WriteButton } from './index'

const link =
  'flex w-fit items-center gap-1.25 min-h-9 mobile:min-h-11 text-[13.5px] text-link hover:text-emphasis'
const collapsed = 3
const review = '已提交，审核后显示。'

function Stamp({ time }: { time: number }) {
  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, '0')
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const clock = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  return (
    <time
      dateTime={date.toISOString()}
      title={`${day} ${clock}`}
      className={cn(
        'flex items-center text-[13px] whitespace-nowrap text-(--quiet) tabular-nums mobile:text-xs',
        "before:mr-2.5 before:font-semibold before:content-['·'] mobile:before:mr-2 max-[366px]:before:hidden",
      )}
    >
      {day}
      <span className="max-[481px]:hidden">  {clock}</span>
    </time>
  )
}

function Entry({
  item,
  parent,
  onReply,
  busy,
  children,
}: {
  item: Comment
  parent?: Comment
  onReply: () => void
  busy: boolean
  children?: ReactNode
}) {
  return (
    <div
      id={`message-${item.id}`}
      className="scroll-mt-[calc(var(--header-height)+16px)]"
    >
      <div className="flex min-h-6 items-center justify-between gap-3.5 leading-[1.55] mobile:gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.75 mobile:gap-x-2">
          <strong
            className={
              item.isAuthor === true
                ? 'font-display text-[18px] leading-[1.2] font-normal tracking-[-0.035em] text-link italic'
                : 'min-w-0 font-semibold text-foreground'
            }
          >
            {item.website && /^https?:\/\//i.test(item.website) ? (
              <a
                href={item.website}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
                className="underline decoration-current/42 decoration-1 underline-offset-3 hover:text-link hover:decoration-current focus-visible:text-link focus-visible:decoration-current"
              >
                {displayName(item)}
              </a>
            ) : (
              displayName(item)
            )}
          </strong>
          {parent && (
            <span className="-ml-0.75 min-w-0 text-[13px] text-(--quiet) mobile:text-xs max-[366px]:text-[11.5px]">
              @{displayName(parent)}
            </span>
          )}
          <Stamp time={item.time} />
        </div>
        <button
          type="button"
          aria-label={`回复${displayName(item)}`}
          aria-expanded={!!children}
          onClick={onReply}
          disabled={busy}
          className={cn(
            '-my-1.5 flex min-h-9 flex-none items-center gap-1.25 text-[13px]',
            'text-(--quiet) hover:text-link aria-expanded:text-link',
            'mobile:-my-2.5 mobile:min-h-11 mobile:gap-1 max-[481px]:min-w-11 max-[481px]:justify-end',
          )}
        >
          <Reply size={15} strokeWidth={1.75} aria-hidden />
          回复
        </button>
      </div>
      <p
        className={cn(
          'mt-1.5 text-[16px] leading-[1.8] tracking-[0.005em] whitespace-pre-wrap text-pretty',
          'mobile:text-[15.5px] mobile:leading-[1.82]',
        )}
      >
        {item.text}
      </p>
      {children}
    </div>
  )
}

function Editor(props: EditorProps) {
  const [module, setModule] = useState<typeof import('./composer') | null>()
  const [session, setSession] = useState<Session>('pending')
  useEffect(() => {
    if (session !== 'pending') return
    const controller = new AbortController()
    const { signal } = controller
    const editor = import('./composer')
    editor.then(
      (value) => {
        if (!signal.aborted) setModule(value)
      },
      () => {
        if (!signal.aborted) setModule(null)
      },
    )
    // StrictMode 试挂载时先清理，表单分包和会话请求并行。
    queueMicrotask(async () => {
      if (signal.aborted) return
      try {
        const [{ readSession }, response] = await Promise.all([
          editor,
          fetch(`${endpoint}/session`, {
            redirect: 'error',
            signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
          }).catch(() => null),
        ])
        if (response?.status !== 200) throw new Error()
        const user = await readSession(response)
        if (!signal.aborted) setSession(user)
      } catch {
        if (!signal.aborted) setSession('failed')
      }
    })
    return () => controller.abort()
  }, [session])
  function reload() {
    if (!module) setModule(undefined)
    setSession('pending')
  }
  if (module)
    return (
      <module.default
        {...props}
        session={session}
        setSession={setSession}
        reload={reload}
      />
    )
  return (
    <div
      aria-live="polite"
      className="mt-4 flex items-center gap-4 text-sm text-muted-foreground"
    >
      {module === null ? (
        <button type="button" className={link} onClick={reload}>
          编辑器加载失败，重试
        </button>
      ) : (
        '正在加载编辑器…'
      )}
      <button type="button" onClick={props.onCancel}>
        取消
      </button>
    </div>
  )
}

function append<T extends Comment>(items: T[], more: T[]) {
  const ids = new Set(items.map((item) => item.id))
  const merged = [...items]
  for (const item of more) {
    if (ids.has(item.id)) continue
    ids.add(item.id)
    merged.push(item)
  }
  return merged
}

type Target = { rootId: string; item: Comment }
type Props = {
  path: string
  title: string
  initial: CommentPage
  autoWrite: boolean
  restored?: Restored
}

function revealNext(previous: Comment[], next: Comment[]) {
  const first = next.find((item) => !previous.some((old) => old.id === item.id))
  if (!first) return
  requestAnimationFrame(() => {
    const row = document.getElementById(`message-${first.id}`)
    row?.querySelector('button')?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: 'nearest' })
  })
}

function usePages(path: string, initial: CommentPage) {
  const [page, setPage] = useState(initial)
  const [loading, setLoading] = useState<'pending' | 'failed'>()
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  function cancelRead() {
    request.current?.abort()
    request.current = null
    setLoading(undefined)
  }

  async function load(number: number, postedId?: string) {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setLoading('pending')
    try {
      const next = await readComments(path, number, controller.signal)
      if (controller.signal.aborted) return
      setLoading(undefined)
      if (postedId && !next.items.some((item) => item.id === postedId)) return
      setPage((current) => ({
        ...next,
        items: number === 1 ? next.items : append(current.items, next.items),
      }))
      if (number > 1) revealNext(page.items, next.items)
    } catch {
      if (!controller.signal.aborted)
        setLoading(number === 1 ? undefined : 'failed')
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  function insert(result: NonNullable<Submission>, rootId?: string) {
    if ('replies' in result) {
      cancelRead()
      const first = append([result], page.items)
      setPage({
        page: 1,
        totalPages: Math.max(page.totalPages, Math.ceil(first.length / 10)),
        items: first.slice(0, 10),
      })
      // 公开数据没有置顶标记。先展示新留言，再按服务端的第一页校准顺序和页数。
      if (page.items.length) load(1, result.id)
      return
    }
    setPage((current) => ({
      ...current,
      items: current.items.map((group) =>
        group.id === rootId
          ? { ...group, replies: append(group.replies, [result]) }
          : group,
      ),
    }))
  }

  return { page, loading, insert, cancelRead, more: () => load(page.page + 1) }
}

export default function Thread({
  path,
  title,
  initial,
  autoWrite,
  restored,
}: Props) {
  const { page, loading, insert, cancelRead, more } = usePages(path, initial)
  const resumed = restored?.target
  const [expanded, setExpanded] = useState(
    () => new Set(typeof resumed === 'object' ? [resumed.rootId] : []),
  )
  const [target, setTarget] = useState<Target | 'new' | 'missing' | null>(
    resumed ?? (autoWrite ? 'new' : null),
  )
  const draft = useRef(restored?.text ?? '')
  const reason = useRef(restored?.reason)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const parent = typeof target === 'object' ? target : null
  const empty = page.items.length === 0

  useLayoutEffect(() => {
    // 浏览器首次定位锚点时，列表还没有撑开页面。仅在读者仍停在锚点时补齐滚动距离。
    const section = document.getElementById('comments')!
    const top = section.getBoundingClientRect().top
    if (location.hash === '#comments' && top > 0 && top < innerHeight)
      section.scrollIntoView()
  }, [])

  function edit(next: typeof target) {
    if (busy) return
    // 读者已选中回复对象，迟到的刷新结果不能移走编辑器。
    if (next && loading === 'pending') cancelRead()
    reason.current = null
    setNotice('')
    setTarget(next)
    if (next) return
    const selector = parent
      ? `#message-${parent.item.id} button`
      : '#comments button'
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(selector)
        ?.focus({ preventScroll: true }),
    )
  }

  function toggle(group: Discussion) {
    const ids = new Set(expanded)
    if (ids.has(group.id)) {
      ids.delete(group.id)
      if (group.replies.slice(collapsed).some((r) => r.id === parent?.item.id))
        edit(null)
    } else ids.add(group.id)
    setExpanded(ids)
  }

  function published(result: Submission) {
    setTarget(null)
    draft.current = ''
    reason.current = null
    if (!result) {
      setNotice(review)
      return
    }
    insert(result, parent?.rootId)
    if (parent) setExpanded(new Set(expanded).add(parent.rootId))
    setNotice('发布成功')
    requestAnimationFrame(() =>
      document
        .getElementById(`message-${result.id}`)
        ?.scrollIntoView({ block: 'nearest' }),
    )
  }

  const editor = target && (
    <Editor
      path={path}
      title={title}
      parent={parent?.item}
      saved={draft}
      page={page.page}
      reason={reason.current}
      missing={target === 'missing'}
      busy={busy}
      onBusy={setBusy}
      onCancel={() => edit(null)}
      onPublished={published}
    />
  )

  function entry(item: Comment, root: Discussion, towards?: Comment) {
    const active = parent?.item.id === item.id
    return (
      <Entry
        item={item}
        parent={towards}
        busy={busy}
        onReply={() => edit(active ? null : { rootId: root.id, item })}
      >
        {active && editor}
      </Entry>
    )
  }

  function replies(group: Discussion) {
    const { replies } = group
    if (!replies.length) return null
    const open = expanded.has(group.id)
    const byId = new Map(replies.map((item) => [item.id, item]))
    return (
      <ol
        className={cn(
          'mt-5 ml-0.5 space-y-5 border-l-2 pl-5.25 text-[14px]',
          'mobile:mt-4.25 mobile:ml-px mobile:space-y-4.25 mobile:pl-3.75 max-[366px]:pl-3',
          '[&>li>div>p]:mt-1.25 [&>li>div>p]:text-[15px] [&>li>div>p]:leading-[1.8]',
        )}
      >
        {replies.slice(0, open ? undefined : collapsed).map((reply) => (
          <li key={reply.id}>
            {entry(
              reply,
              group,
              reply.parentId ? byId.get(reply.parentId) : undefined,
            )}
          </li>
        ))}
        {replies.length > collapsed && (
          <li>
            <button
              type="button"
              aria-expanded={open}
              className={cn(link, '-mt-2.5 mobile:-mt-3.25 mobile:-mb-2')}
              onClick={() => toggle(group)}
              disabled={busy}
            >
              {open
                ? '收起回复'
                : `展开另外 ${replies.length - collapsed} 条回复`}
              {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          </li>
        )}
      </ol>
    )
  }

  const write = target !== 'new' && (
    <WriteButton onClick={() => edit('new')} disabled={busy}>
      {empty ? '写下第一条' : '写'}
      {title}
    </WriteButton>
  )

  return (
    <>
      {!empty && write}
      <div className="col-span-full min-w-0">
        {(target === 'new' || target === 'missing') && editor}
        <div aria-live="polite" className="text-sm text-muted-foreground">
          {notice === review ? (
            <p className="mt-4.5 flex min-h-9 items-center gap-2">
              <Check size={16} />
              {notice}
            </p>
          ) : (
            <span className="sr-only">
              {notice ||
                (page.page > 1
                  ? `已加载第 ${page.page} 页${title}`
                  : `${title}加载完成`)}
            </span>
          )}
        </div>
        {empty && write && <div className="mt-3">{write}</div>}
        {!empty && (
          <ol className="mt-5.75 divide-y divide-border/82 mobile:mt-3.5 mobile:text-[14.5px]">
            {page.items.map((group) => (
              <li
                key={group.id}
                className="py-6.5 first:pt-0 last:pb-0 mobile:py-5.5"
              >
                {entry(group, group)}
                {replies(group)}
              </li>
            ))}
          </ol>
        )}
        {page.page < page.totalPages && (
          <button
            type="button"
            className={cn(link, 'mx-auto mt-5.25 -mb-2.25 min-h-10')}
            disabled={busy || loading === 'pending'}
            onClick={more}
            aria-live="polite"
          >
            {loading === 'failed'
              ? '加载失败，重试'
              : loading
                ? '正在加载…'
                : '加载更多'}
            <ChevronDown size={15} />
          </button>
        )}
      </div>
    </>
  )
}
