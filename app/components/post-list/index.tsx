import { useMemo } from 'react'
import { Link } from 'react-router'
import { useActiveSection } from '@/hooks/use-active-section'
import { preloadImage } from '@/lib/preload-image'
import { SectionLinks, sectionLinkClass } from '../main-layout/section-links'

export type ContentLink = {
  title: string
  slug: string
  url: string
  headerImage?: string | null
}

type PostListProps = {
  basePath: '/posts' | '/thoughts'
  links: ContentLink[]
  currentSlug?: string
  pageItems?: ContentLink[]
}

export function PostList({
  basePath,
  links,
  currentSlug,
  pageItems,
}: PostListProps) {
  const title = basePath === '/posts' ? '所有文章' : '所有絮语'
  const sections = useMemo(
    () =>
      pageItems?.map((item) => ({
        depth: 2,
        slug: `entry-${item.slug}`,
        value: item.title,
      })) ?? [],
    [pageItems],
  )
  const sectionIds = new Set(sections.map((section) => section.slug))
  const activeId = useActiveSection(sections, {
    topLine: 0.34,
    highlightBeforeFirst: true,
  })

  return (
    <SectionLinks label={title} href={basePath}>
      {links.map((info) => {
        const id = `entry-${info.slug}`
        const onPage = sectionIds.has(id)
        const current = onPage ? activeId === id : currentSlug === info.slug
        const preloadCover =
          !onPage && !current && info.headerImage
            ? () => preloadImage(info.headerImage)
            : undefined
        return (
          <li key={info.slug}>
            <Link
              className={sectionLinkClass}
              to={onPage ? `#${id}` : info.url}
              onMouseEnter={preloadCover}
              onFocus={preloadCover}
              aria-current={
                current ? (onPage ? 'location' : 'page') : undefined
              }
            >
              {info.title}
            </Link>
          </li>
        )
      })}
    </SectionLinks>
  )
}
