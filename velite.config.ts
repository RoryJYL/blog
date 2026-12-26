import { writeFile } from 'node:fs/promises'
import rehypeShiki from '@shikijs/rehype'
import type { Root as HtmlRoot } from 'hast'
import type { Root } from 'mdast'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeSlug from 'rehype-slug'
import { context, defineConfig, s } from 'velite'
import sizes from './content/image-sizes.json'
import {
  buildExcerpt,
  calculateReadingTime,
  extractToc,
} from './lib/content-helpers'
import { imageSize, remoteImageUrl, visitImages } from './lib/content-images'

/**
 * velite 的 `s.path()` 返回相对 `root` 的完整路径（`posts/foo`），
 * 而站点的 URL 结构是 `/post/<slug>`，所以要把目录前缀剥掉。
 */
const stripDir = (dir: string) => (path: string) =>
  path.replace(new RegExp(`^${dir}/`), '')

// s.isodate() 会按构建机时区解释无时区的时间。先补齐东八区偏移，
// 让页面日期、排序和 Atom 订阅源使用同一个发布时间。
const contentDate = s
  .string()
  .trim()
  .transform((value) => {
    if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return value
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T00:00:00+08:00`
    // 兼容原文里的单数字小时，如 2026-12-03 0:10。
    const iso = value.replace(' ', 'T').replace(/T(\d):/, 'T0$1:')
    return `${iso}+08:00`
  })
  .pipe(s.isodate())

const DATE_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const displayDate = (iso: string) => DATE_FORMAT.format(new Date(iso))

function requireSize(src: string) {
  const url = remoteImageUrl(src)
  if (!url) return
  const size = imageSize(sizes, url)
  if (!size) {
    throw new Error(
      `${context().file.path} 缺少图片尺寸 ${src}，请运行 pnpm images:sync`,
    )
  }
  return size
}

// 正文与摘要并行编译，只有完整正文能决定默认封面。
function rehypeImages({ intro = false } = {}) {
  return (tree: HtmlRoot) => {
    const { file } = context()
    if ((file.records as { draft?: boolean }).draft) return
    visitImages(tree, (src, node) => {
      if (!intro) file.data.firstImage ??= src
      Object.assign(node.properties, requireSize(src))
    })
  }
}

// 列表保留首段内的链接和行内代码，订阅源继续使用原来的纯文本摘要。
function firstParagraph() {
  return (tree: Root) => {
    const paragraph = tree.children.find(
      (node) =>
        node.type === 'paragraph' &&
        node.children.some((child) => child.type !== 'image'),
    )
    tree.children = tree.children.filter(
      (node) =>
        node === paragraph ||
        node.type === 'definition' ||
        node.type === 'mdxjsEsm',
    )
  }
}

export default defineConfig({
  root: 'content',
  // 校验失败直接让构建失败，而不是静默跳过文件
  strict: true,
  // 在生成内容数据前移除草稿。
  prepare(data) {
    data.posts = data.posts.filter((post) => !post.draft)
    data.thoughts = data.thoughts.filter((thought) => !thought.draft)
  },
  async complete({ posts, thoughts }) {
    const paths = new Set<string>()
    for (const { url, commentPath } of [...posts, ...thoughts]) {
      if (!/^\/(post|thought)\/[a-zA-Z0-9_-]+$/.test(commentPath)) {
        throw new Error(`${url} 的评论路径无效：${commentPath}`)
      }
      if (paths.has(commentPath)) {
        throw new Error(`评论路径重复：${commentPath}`)
      }
      paths.add(commentPath)
    }
    await writeFile(
      '.velite/comment-paths.json',
      JSON.stringify([...paths].sort()),
    )
  },
  collections: {
    posts: {
      name: 'Post',
      pattern: 'posts/*.mdx',
      schema: s
        .object({
          title: s.string(),
          date: contentDate,
          category: s.string(),
          commentPath: s.string().optional(),
          tags: s.array(s.string()).default([]),
          headerImage: s.string().optional(),
          draft: s.boolean().default(false),
          slug: s.path().transform(stripDir('posts')),
          code: s.mdx({ rehypePlugins: [rehypeImages] }),
          intro: s.mdx({
            remarkPlugins: [firstParagraph],
            rehypePlugins: [[rehypeImages, { intro: true }]],
          }),
        })
        .transform((post) => {
          const { file } = context()
          const url = `/post/${post.slug}`
          const raw = file.content ?? ''
          const headerImage =
            post.headerImage ??
            (file.data.firstImage as string | undefined) ??
            null

          return {
            ...post,
            url,
            commentPath: post.commentPath ?? url,
            displayDate: displayDate(post.date),
            excerpt: buildExcerpt(raw),
            headerImage,
            headerImageSize:
              headerImage && !post.draft ? requireSize(headerImage) : undefined,
            readingTime: calculateReadingTime(raw),
            toc: extractToc(raw),
          }
        }),
    },
    thoughts: {
      name: 'Thought',
      pattern: 'thoughts/*.mdx',
      schema: s
        .object({
          title: s.string(),
          date: contentDate,
          draft: s.boolean().default(false),
          slug: s.path().transform(stripDir('thoughts')),
          commentPath: s.string().optional(),
          code: s.mdx({ rehypePlugins: [rehypeImages] }),
        })
        .transform((post) => {
          const { file } = context()
          const url = `/thought/${post.slug}`
          const raw = file.content ?? ''

          return {
            ...post,
            url,
            commentPath: post.commentPath ?? url,
            displayDate: displayDate(post.date),
            excerpt: buildExcerpt(raw),
            readingTime: calculateReadingTime(raw),
          }
        }),
    },
  },
  mdx: {
    rehypePlugins: [
      rehypeSlug,
      [rehypeAutolinkHeadings, { behavior: 'append' }],
      // 构建期高亮：客户端不跑高亮器，明暗主题由 CSS 变量切换。
      // 具体样式见 app/globals.css 里的 .shiki 规则。
      [
        // biome-ignore lint/suspicious/noExplicitAny: Velite 打包的 unified 类型和插件自身的声明对不上
        rehypeShiki as any,
        {
          themes: { light: 'github-light', dark: 'github-dark' },
          defaultColor: false,
          fallbackLanguage: 'text',
          onFallback: ({ requestedLanguage }: { requestedLanguage: string }) =>
            console.warn(
              `[shiki] 未知语言 "${requestedLanguage}"，按纯文本处理`,
            ),
        },
      ],
    ],
  },
})
