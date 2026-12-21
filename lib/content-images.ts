import type { Element, Root } from 'hast'
import { visit } from 'unist-util-visit'

export type ImageSizes = Record<string, { width: number; height: number }>

// 同步和构建都以 MDX 实际生成的 img 为准，包含引用式图片，跳过代码示例。
export function visitImages(
  tree: Root,
  onImage: (src: string, node: Element) => void,
) {
  visit(tree, 'element', (node) => {
    const { src } = node.properties
    if (node.tagName === 'img' && typeof src === 'string') onImage(src, node)
  })
}

export function remoteImageUrl(src: string) {
  return /^https?:\/\//i.test(src) ? new URL(src).href : null
}

export function imageSize(sizes: ImageSizes, url: string) {
  const size = sizes[url]
  if (!size) return
  const { width, height } = size
  if (
    Number.isSafeInteger(width) &&
    width > 0 &&
    Number.isSafeInteger(height) &&
    height > 0
  ) {
    return { width, height }
  }
}
