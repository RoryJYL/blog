export type Comment = {
  id: string
  name: string
  website?: string
  text: string
  time: number
  isAuthor: boolean
  parentId?: string
}

export function displayName(item: Comment) {
  return item.isAuthor === true ? 'Rory' : item.name
}

export type Discussion = Comment & { replies: Comment[] }
export type CommentPage = {
  page: number
  totalPages: number
  items: Discussion[]
}

export type Reader = {
  version: string
  name: string | null
  providers: ('github' | 'email')[]
  website: string | null
  contactEmail: string | null
  shareLoginEmail: boolean
}

export type Session = Reader | null | 'pending' | 'failed'

export const endpoint = '/api/comments'
export const draftKey = 'comments:github'

export async function readComments(
  path: string,
  page: number,
  signal: AbortSignal,
): Promise<CommentPage> {
  const query = new URLSearchParams({ path, page: String(page) })
  const response = await fetch(`${endpoint}?${query}`, {
    credentials: 'omit',
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  })
  if (!response.ok) throw new Error('读取失败')
  return response.json()
}

export type Submission = Discussion | Comment | null
