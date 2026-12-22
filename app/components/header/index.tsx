import { Link } from 'react-router'
import { cn } from '@/lib/tailwind-utils'
import { MobileNav } from './mobile-nav'
import { ModeToggle } from './mode-toggle'
import { NavLinks } from './nav-links'

export function Header({ isNotFound }: { isNotFound: boolean }) {
  return (
    <header
      className={cn(
        'sticky top-0 z-5 h-(--header-height)',
        'grid grid-cols-[1fr_auto_auto] items-center gap-x-1',
        'border-b bg-background px-(--site-gutter) leading-[normal]',
        'mobile:gap-x-0',
      )}
    >
      <Link
        className={cn(
          'site-name relative justify-self-start',
          'text-[20px] font-semibold tracking-[-0.028em] whitespace-nowrap',
        )}
        to="/"
      >
        Rory’s Blog
      </Link>
      <nav
        className="grid auto-cols-fr grid-flow-col gap-0.5 mobile:hidden mr-0.5"
        aria-label="主导航"
      >
        <NavLinks />
      </nav>
      {isNotFound ? (
        <div data-404-actions="" className="contents">
          <HeaderActions />
        </div>
      ) : (
        <HeaderActions />
      )}
    </header>
  )
}

export function HeaderActions() {
  return (
    <>
      <ModeToggle />
      <MobileNav />
    </>
  )
}
