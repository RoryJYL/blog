import type { ComponentProps, MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/tailwind-utils'

export const sectionLinkClass = cn(
  'block py-1.5',
  'text-[14px] leading-[1.6] wrap-anywhere text-muted-foreground',
  'mobile:py-2.75',
  'hover:text-emphasis focus-visible:-outline-offset-2',
  'aria-[current]:font-semibold aria-[current]:text-foreground',
)

type SectionLinkProps = {
  slug: string
  active: boolean
  className?: string
  children: ReactNode
  onSelect?: (slug: string) => void
}

export function SectionLink({
  slug,
  active,
  className,
  children,
  onSelect,
}: SectionLinkProps) {
  const hash = `#${encodeURIComponent(slug)}`

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    const target = document.getElementById(slug)
    if (!target) return

    event.preventDefault()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' })
    history.replaceState(history.state, '', hash)
    onSelect?.(slug)
  }

  return (
    <a
      href={hash}
      className={cn(sectionLinkClass, className)}
      aria-current={active ? 'location' : undefined}
      onClick={handleClick}
    >
      {children}
    </a>
  )
}

type SectionLinksProps = ComponentProps<'ul'> & {
  label: string
  href?: string
}

export function SectionLinks({ label, href, ...listProps }: SectionLinksProps) {
  return (
    <nav aria-label={label} className="flex min-h-0 flex-col">
      <h2 className="mb-2.75 border-b pb-2.5 text-[15px] font-semibold">
        {href ? <Link to={href}>{label}</Link> : label}
      </h2>
      <ul {...listProps} />
    </nav>
  )
}
