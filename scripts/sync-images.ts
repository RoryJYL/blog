import { existsSync } from 'node:fs'
import { glob, readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { compile } from '@mdx-js/mdx'
import sharp from 'sharp'
import { parse } from 'yaml'
import {
  type ImageSizes,
  imageSize,
  remoteImageUrl,
  visitImages,
} from '../lib/content-images.ts'

const manifest = 'content/image-sizes.json'
const {
  values: { force },
} = parseArgs({ options: { force: { type: 'boolean' } } })

async function collectImages(path: string, urls: Set<string>) {
  const raw = (await readFile(path, 'utf8')).trim()
  const matter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw)
  const meta = parse(matter?.[1] ?? '') ?? {}
  if (meta.draft) return

  const add = (src: string) => {
    const url = remoteImageUrl(src)
    if (url) urls.add(url)
  }
  if (meta.headerImage) add(meta.headerImage)
  await compile(
    { path, value: raw.slice(matter?.[0].length) },
    {
      rehypePlugins: [() => (tree) => visitImages(tree, add)],
    },
  )
}

async function fetchSize(url: string) {
  console.log(`读取图片尺寸 ${url}`)
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw new Error(`HTTP ${response.status} ${url}`)
  const { autoOrient } = await sharp(await response.arrayBuffer()).metadata()
  return autoOrient
}

const urls = new Set<string>()
for await (const path of glob('content/{posts,thoughts}/[!_]*.mdx')) {
  await collectImages(path, urls)
}

const previous = existsSync(manifest) ? await readFile(manifest, 'utf8') : '{}'
const current: ImageSizes = JSON.parse(previous)
const next: ImageSizes = {}
for (const url of [...urls].sort()) {
  const cached = force ? undefined : imageSize(current, url)
  next[url] = cached ?? (await fetchSize(url))
}

// 全部成功后再写，清理不再引用的图片。
const output = `${JSON.stringify(next, null, 2)}\n`
if (output !== previous) await writeFile(manifest, output)
console.log(`已同步 ${urls.size} 张图片`)
