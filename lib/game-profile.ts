import { mkdir, writeFile } from 'node:fs/promises'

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

// 预渲染时把详情和列表保存在同一次构建里。开发时由 Vite 转发到单游戏接口。
export async function gameDetailsUrl(
  endpoint: 'trophy-details' | 'achievement-details',
  id: string | number,
  selectDetails: () => object | undefined,
) {
  const directory = `/api/${endpoint}`
  const path = `${directory}/${encodeURIComponent(id)}`
  if (!import.meta.env.PROD) return path

  const details = selectDetails()
  if (!details) return null

  await mkdir(`build/client${directory}`, { recursive: true })
  await writeFile(`build/client${path}.json`, JSON.stringify(details))
  return `${path}.json`
}
