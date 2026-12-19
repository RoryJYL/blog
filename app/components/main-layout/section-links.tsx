import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/tailwind-utils'

export const sectionLinkClass = cn(
  'block py-1.5',
  'text-[14px] leading-[1.6] wrap-anywhere text-muted-foreground',
  'mobile:py-2.75',
  'hover:text-emphasis focus-visible:-outline-offset-2',
  'aria-[current]:font-semibold aria-[current]:text-foreground',
)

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
