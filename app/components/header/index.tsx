import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { SITE_TITLE } from '@/lib/site-config.mjs'
import { MobileNav } from './mobile-nav'
import { ModeToggle } from './mode-toggle'
import { navLinks } from './nav-links'

export function Header() {
  return (
    <nav className="sticky top-0 z-2 h-14 px-4 xl:px-0 bg-background border-b border-foreground/5">
      <div className="mx-auto flex h-full items-center xl:max-w-7xl md:max-w-5xl">
        <h1 className="font-medium px-2">
          <Link to="/">{SITE_TITLE}</Link>
        </h1>
        <div className="hidden md:flex ml-2">
          <Navigation />
        </div>
        <div className="ml-auto flex items-center">
          <ModeToggle />
          <MobileNav />
        </div>
      </div>
    </nav>
  )
}

function Navigation() {
  return (
    <>
      {navLinks.map((link) => (
        <Button
          className="px-2.5 py-1.5"
          variant="ghost"
          key={link.href}
          asChild
        >
          <Link to={link.href}>{link.title}</Link>
        </Button>
      ))}
    </>
  )
}
