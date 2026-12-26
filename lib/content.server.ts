import { type Post, posts, type Thought, thoughts } from '../.velite'

export const POST_PAGE_SIZE = 5
export const THOUGHT_PAGE_SIZE = 10

const byDateDesc = (a: { date: string }, b: { date: string }) =>
  new Date(b.date).getTime() - new Date(a.date).getTime()

// 过滤掉草稿并按日期排序
const publishedPosts: Post[] = posts.filter((p) => !p.draft).sort(byDateDesc)
const publishedThoughts: Thought[] = thoughts
  .filter((t) => !t.draft)
  .sort(byDateDesc)

export function getRecentUpdates() {
  return [...publishedPosts, ...publishedThoughts]
    .sort(byDateDesc)
    .slice(0, 3)
    .map((item) => ({
      type: 'category' in item ? '文章' : '絮语',
      title: item.title,
      url: item.url,
      displayDate: item.displayDate,
    }))
}

function toLink({ title, slug, url }: Post | Thought) {
  return { title, slug, url }
}

// 侧栏和相邻导航共用轻量索引，避免带出其他条目的正文。
export const postLinks = publishedPosts.map((post) => ({
  ...toLink(post),
  headerImage: post.headerImage,
}))
export const thoughtLinks = publishedThoughts.map(toLink)

export function getRecentPosts() {
  return publishedPosts.slice(0, 3).map(toLink)
}

function paginate<T>(items: T[], page: number, pageSize: number) {
  const totalPages = Math.ceil(items.length / pageSize)
  if (!Number.isInteger(page) || page < 1 || page > Math.max(1, totalPages)) {
    throw new Response(null, { status: 404 })
  }
  const start = (page - 1) * pageSize
  return { totalPages, items: items.slice(start, start + pageSize) }
}

export function getPosts(page: number) {
  const { items, totalPages } = paginate(publishedPosts, page, POST_PAGE_SIZE)
  return {
    page,
    totalPages,
    links: postLinks,
    items: items.map((post) => ({
      ...toLink(post),
      headerImage: post.headerImage,
      headerImageSize: post.headerImageSize,
      displayDate: post.displayDate,
      category: post.category,
      intro: post.intro,
    })),
  }
}

export function getThoughts(page: number) {
  const { items, totalPages } = paginate(
    publishedThoughts,
    page,
    THOUGHT_PAGE_SIZE,
  )
  return {
    page,
    totalPages,
    links: thoughtLinks,
    items: items.map((thought) => ({
      ...toLink(thought),
      displayDate: thought.displayDate,
      code: thought.code,
    })),
  }
}

function navigation<T>(links: T[], index: number) {
  return {
    links,
    previous: index > 0 ? links[index - 1] : undefined,
    next: links.at(index + 1),
  }
}

function detail({
  slug,
  commentPath,
  title,
  displayDate,
  readingTime,
  code,
}: Post | Thought) {
  return { slug, commentPath, title, displayDate, readingTime, code }
}

export function getPost(slug: string) {
  const index = publishedPosts.findIndex((post) => post.slug === slug)
  if (index === -1) throw new Response(null, { status: 404 })

  const post = publishedPosts[index]
  return {
    post: {
      ...detail(post),
      headerImage: post.headerImage,
      headerImageSize: post.headerImageSize,
      category: post.category,
      tags: post.tags,
      toc: post.toc,
    },
    ...navigation(postLinks, index),
  }
}

export function getThought(slug: string) {
  const index = publishedThoughts.findIndex((thought) => thought.slug === slug)
  if (index === -1) throw new Response(null, { status: 404 })

  return {
    thought: detail(publishedThoughts[index]),
    ...navigation(thoughtLinks, index),
  }
}
