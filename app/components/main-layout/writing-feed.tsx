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
        '[&>article+article]:mt-7.75',
        '[&>article+article]:border-t',
        '[&>article+article]:pt-7.75',
        'mobile:[&>article+article]:mt-6 mobile:[&>article+article]:pt-6',
      )}
    >
      <h1 className="sr-only">{title}</h1>
      {children}
    </div>
  )
}
