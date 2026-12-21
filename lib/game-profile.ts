import { mkdir, writeFile } from 'node:fs/promises'
import { type GameDetail, visibleDetails } from './game-details'

// React Router can invoke a loader separately for .data and HTML. Only
// prerendering shares a snapshot. Development must keep reading live data.
export function gameProfile<Source, Summary>(
  baseUrl: string | undefined,
  summarize: (profile: Source) => Promise<Summary>,
) {
  let snapshot: Promise<Summary> | undefined

  async function read() {
    const response = await fetch(`${baseUrl}/api/profile-summary`)
    if (!response.ok)
      throw new Error(`Profile request failed (${response.status})`)
    return summarize(await response.json())
  }

  return () => {
    if (!import.meta.env.PROD) return read()
    snapshot ??= read()
    return snapshot
  }
}

// 7 行能填满常见手机及 1080p 桌面的弹窗。两种剧透设置共享相同的条目引用。
const PREVIEW_ROWS = 7

export type GamePreview<T> = {
  withSpoilers: T[]
  withoutSpoilers: T[]
}

export function gamePreview<T extends GameDetail>(
  items?: T[],
): GamePreview<T> | undefined {
  if (!items) return
  return {
    withSpoilers: visibleDetails(items, true).slice(0, PREVIEW_ROWS),
    withoutSpoilers: visibleDetails(items, false).slice(0, PREVIEW_ROWS),
  }
}

// 预渲染时把详情和列表保存在同一次构建里。开发时由 Vite 转发到单游戏接口。
export async function gameDetailsUrl(
  endpoint: 'trophy-details' | 'achievement-details',
  id: string | number,
  details: object | undefined,
) {
  const directory = `/api/${endpoint}`
  const path = `${directory}/${encodeURIComponent(id)}`
  if (!import.meta.env.PROD) return path

  if (!details) return null

  await mkdir(`build/client${directory}`, { recursive: true })
  await writeFile(`build/client${path}.json`, JSON.stringify(details))
  return `${path}.json`
}
