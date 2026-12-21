import type { ReactNode } from 'react'
import { Link, useLinkClickHandler, useLocation } from 'react-router'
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
  const { pathname, search } = useLocation()
  const hash = `#${encodeURIComponent(slug)}`
  const navigate = useLinkClickHandler(
    { pathname, search, hash },
    { state: { smoothScroll: true } },
  )

  return (
    <a
      href={hash}
      className={cn(sectionLinkClass, className)}
      aria-current={active ? 'location' : undefined}
      onClick={(event) => {
        navigate(event)
        if (event.defaultPrevented) onSelect?.(slug)
      }}
    >
      {children}
    </a>
  )
}

type SectionLinksProps = {
  label: string
  href?: string
  children: ReactNode
}

export function SectionLinks({ label, href, children }: SectionLinksProps) {
  return (
    <nav aria-label={label}>
      <h2 className="mb-2.75 border-b pb-2.5 text-[15px] font-semibold">
        {href ? <Link to={href}>{label}</Link> : label}
      </h2>
      <ul>{children}</ul>
    </nav>
  )
}
