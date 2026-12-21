import { type ReactNode, useEffect, useState } from 'react'
import type { TrophyDetail } from '@/lib/playstation-types'
import type { SteamAchievementDetail } from '@/lib/steam-types'

type Lists = {
  trophies: TrophyDetail[]
  achievements: SteamAchievementDetail[]
}

async function fetchList(url: string, field: keyof Lists): Promise<unknown[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const items = (await response.json())[field]
  if (!Array.isArray(items)) throw new Error(`Missing ${field}`)
  return items
}

// 同一游戏共用进行中的请求，关闭弹窗后仍可复用结果。失败不缓存。
const requests = new Map<string, Promise<unknown[]>>()

function loadList(url: string, field: keyof Lists) {
  const cached = requests.get(url)
  if (cached) return cached

  const request = fetchList(url, field)
  request.catch(() => requests.delete(url))
  requests.set(url, request)
  return request
}

type DetailListProps<K extends keyof Lists> = {
  url: string | null
  field: K
  children: (items: Lists[K]) => ReactNode
}

export function DetailList<K extends keyof Lists>({
  url,
  field,
  children,
}: DetailListProps<K>) {
  const [result, setResult] = useState<'loading' | 'failed' | Lists[K]>(
    'loading',
  )
  const loading = result === 'loading'
  const label = field === 'trophies' ? '奖杯' : '成就'

  useEffect(() => {
    if (!url || !loading) return
    let cancelled = false
    loadList(url, field).then(
      (items) => {
        if (!cancelled) setResult(items as Lists[K])
      },
      () => {
        if (!cancelled) setResult('failed')
      },
    )
    return () => {
      cancelled = true
    }
  }, [url, field, loading])

  if (url && Array.isArray(result) && result.length) return children(result)

  return (
    <div role="status" className="py-4 text-sm text-muted-foreground">
      {!url || Array.isArray(result) ? (
        <span>{label}详情暂不可用。</span>
      ) : loading ? (
        <span>正在加载{label}详情…</span>
      ) : (
        <>
          {label}详情加载失败。
          <button
            type="button"
            className="px-2 py-1 font-medium text-link hover:text-emphasis"
            onClick={() => setResult('loading')}
          >
            重试
          </button>
        </>
      )}
    </div>
  )
}
