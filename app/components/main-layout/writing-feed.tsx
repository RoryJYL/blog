import type { ReactNode } from 'react'
import { cn } from '@/lib/tailwind-utils'

export function WritingFeed({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        '[&>article]:scroll-mt-[calc(var(--header-height)+var(--content-top))]',
        // 分隔线放在前一篇底部，让每篇的锚点和标题顶部重合。
        '[&>article:not(:last-child)]:mb-7.75 [&>article:not(:last-child)]:border-b',
        '[&>article:not(:last-child)]:pb-7.75',
        'mobile:[&>article:not(:last-child)]:mb-6 mobile:[&>article:not(:last-child)]:pb-6',
      )}
    >
      <h1 className="sr-only">{title}</h1>
      {children}
    </div>
  )
}
