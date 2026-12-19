import type { ReactNode } from 'react'
import { cn } from '@/lib/tailwind-utils'

type MainLayoutProps = {
  main: ReactNode
  right: ReactNode
}

export default function MainLayout({ main, right }: MainLayoutProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_clamp(224px,23vw,288px)]',
        'gap-x-[clamp(32px,3.6vw,48px)]',
        'pt-(--content-top) pb-16',
        'max-940:block mobile:pb-11',
      )}
    >
      <div className="min-w-0">{main}</div>
      <aside
        className={cn(
          'sticky top-[calc(var(--header-height)+var(--content-top))]',
          'mt-1.5 max-h-[calc(100svh-var(--header-height)-48px)]',
          'space-y-8 self-start',
          'overflow-auto [scrollbar-width:thin]',
          'max-940:hidden',
        )}
      >
        {right}
      </aside>
    </div>
  )
}
