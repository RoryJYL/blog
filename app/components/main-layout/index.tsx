import { type ReactNode, useInsertionEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { cn } from '@/lib/tailwind-utils'

type MainLayoutProps = {
  main: ReactNode
  right: ReactNode
}

export default function MainLayout({ main, right }: MainLayoutProps) {
  const location = useLocation()
  const action = useNavigationType()

  // 让 ScrollRestoration 在本次布局中完成唯一一次滚动。前进、后退仍即时恢复。
  useInsertionEffect(() => {
    if (action === 'POP' || !location.state?.smoothScroll) return
    const classes = document.documentElement.classList
    classes.add('motion-safe:scroll-smooth')
    queueMicrotask(() => classes.remove('motion-safe:scroll-smooth'))
  }, [action, location])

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
