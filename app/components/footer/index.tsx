import { Rss } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/tailwind-utils'

export function Footer() {
  return (
    <footer
      className={cn(
        'mx-(--site-gutter) min-h-22',
        'flex items-center justify-between',
        'text-[14px] text-copy',
        '[main:not(:has(#latest))+&]:border-t',
        'mobile:min-h-18.5',
      )}
    >
      <span>
        © 2021–<span data-year="">{new Date().getFullYear()}</span>{' '}
        <Link to="/">Rory</Link>
      </span>
      <a
        className="flex min-h-11 items-center gap-[0.52em]"
        href="/atom.xml"
        title="订阅 Atom"
      >
        <Rss className="size-[1.2em] stroke-[1.6]" aria-hidden="true" /> RSS
      </a>
    </footer>
  )
}
