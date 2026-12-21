'use client'

import { useActiveSection } from '@/hooks/use-active-section'
import { SectionLink, SectionLinks } from '../main-layout/section-links'

const indentByDepth = ['pl-0', 'pl-3', 'pl-6', 'pl-9', 'pl-12']

type TocItem = {
  depth: number
  value: string
  slug: string
}

type TableOfContentsProps = {
  toc: TocItem[]
  onItemClick?: (slug: string) => void
}

export default function TableOfContents({
  toc,
  onItemClick,
}: TableOfContentsProps) {
  const searchToc = [{ depth: 1, value: '', slug: 'h1' }, ...toc]
  const activeId = useActiveSection(searchToc, {
    topLine: 0.2,
    depths: [2, 3, 4, 5, 6],
  })

  return (
    <SectionLinks label="本文目录">
      {toc.map((item) => (
        <li key={item.slug}>
          <SectionLink
            className={indentByDepth[item.depth - 2]}
            slug={item.slug}
            active={activeId === item.slug}
            onSelect={onItemClick}
          >
            {item.value}
          </SectionLink>
        </li>
      ))}
    </SectionLinks>
  )
}
