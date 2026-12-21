import { type ReactNode, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { type Details, visibleDetails } from '@/lib/game-details'
import type { GamePreview } from '@/lib/game-profile'
import { cn } from '@/lib/tailwind-utils'

type Result<T> = 'loading' | 'failed' | { items: T[]; cached: boolean }

async function fetchList(
  url: string,
  field: keyof Details,
): Promise<unknown[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const items = (await response.json())[field]
  if (!Array.isArray(items)) throw new Error(`Missing ${field}`)
  return items
}

// 请求中共享 Promise，成功后直接读数组，重开弹窗的首帧就有数据。
const lists = new Map<string, Promise<unknown[]> | unknown[]>()

// 点击时就启动请求，弹窗挂载后复用它，不必等布局测量完成。
export function loadGameDetails(url: string | null, field: keyof Details) {
  if (!url) return
  const cached = lists.get(url)
  if (cached) return Promise.resolve(cached)

  const request = fetchList(url, field)
  request.then(
    (items) => lists.set(url, items),
    () => lists.delete(url),
  )
  lists.set(url, request)
  return request
}

type DetailListProps<K extends keyof Details> = {
  url: string | null
  field: K
  preview?: GamePreview<Details[K]>
  showSpoilers: boolean
  children: (item: Details[K], loading: 'eager' | 'lazy') => ReactNode
}

export function DetailList<K extends keyof Details>({
  url,
  field,
  preview,
  showSpoilers,
  children,
}: DetailListProps<K>) {
  const [result, setResult] = useState<Result<Details[K]>>(() => {
    const items = url ? lists.get(url) : []
    return Array.isArray(items)
      ? { items: items as Details[K][], cached: true }
      : 'loading'
  })
  const loading = result === 'loading'

  useEffect(() => {
    if (!loading) return
    let cancelled = false
    loadGameDetails(url, field)?.then(
      (items) => {
        if (!cancelled)
          setResult({ items: items as Details[K][], cached: false })
      },
      () => {
        if (!cancelled) setResult('failed')
      },
    )
    return () => {
      cancelled = true
    }
  }, [url, field, loading])

  const initial =
    preview?.[showSpoilers ? 'withSpoilers' : 'withoutSpoilers'] ?? []
  const loaded = typeof result !== 'string'
  const items = loaded ? visibleDetails(result.items, showSpoilers) : initial
  const rows = items.map((item, index) =>
    children(item, index < initial.length ? 'eager' : 'lazy'),
  )
  // 缓存命中时整张列表一起展开，首次打开只让追加的部分淡入。
  const append = loaded && !result.cached && rows.length > initial.length
  return (
    <div
      aria-busy={loading}
      className={cn(
        'flex flex-col items-start gap-4 pb-2',
        'transition-opacity duration-100 starting:opacity-60',
      )}
    >
      {append ? rows.slice(0, initial.length) : rows}
      {append && (
        <div className="flex w-full flex-col gap-4 transition-opacity duration-150 starting:opacity-0">
          {rows.slice(initial.length)}
        </div>
      )}
      {(!loaded || !result.items.length) && (
        <DetailStatus
          label={field === 'trophies' ? '奖杯' : '成就'}
          status={loaded ? 'unavailable' : result}
          onRetry={() => setResult('loading')}
        />
      )}
    </div>
  )
}

function DetailStatus({
  label,
  status,
  onRetry,
}: {
  label: string
  status: 'loading' | 'failed' | 'unavailable'
  onRetry: () => void
}) {
  // 展开完成后再显示状态，避免快请求闪一下。重试沿用同一容器，立即反馈。
  return (
    <div
      className={cn(
        'grid min-h-12 w-full place-items-center only:min-h-24',
        'text-sm text-muted-foreground',
        'transition-opacity delay-450 duration-150 starting:opacity-0',
      )}
    >
      {status === 'unavailable' ? (
        <span role="status">{label}详情暂不可用。</span>
      ) : status === 'loading' ? (
        <Spinner
          aria-label={`正在加载${label}详情`}
          className="size-5 motion-reduce:animate-none"
        />
      ) : (
        <Button
          type="button"
          variant="ghost"
          className="h-11 gap-1.5 hover:bg-transparent"
          aria-description={`${label}详情加载失败`}
          onClick={(event) => {
            event.currentTarget
              .closest('dialog')
              ?.focus({ preventScroll: true })
            onRetry()
          }}
        >
          重试
          <RefreshCw aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
