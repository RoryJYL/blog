import { useMemo } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useActiveSection } from '@/hooks/use-active-section'
import {
  POST_PAGE_SIZE,
  type Post,
  publishedPosts,
  publishedThoughts,
  THOUGHT_PAGE_SIZE,
  type Thought,
} from '@/lib/content'
import { preloadImage } from '@/lib/preload-image'
import { SectionLinks, sectionLinkClass } from '../main-layout/section-links'

export function PostList({ currentSlug }: { currentSlug?: string }) {
  const { pathname } = useLocation()
  const { page } = useParams()
  const isPost = pathname.startsWith('/post')
  const infos: (Post | Thought)[] = isPost ? publishedPosts : publishedThoughts
  const title = isPost ? '所有文章' : '所有絮语'
  const href = isPost ? '/posts' : '/thoughts'
  const size = isPost ? POST_PAGE_SIZE : THOUGHT_PAGE_SIZE
  const start = (Number(page ?? 1) - 1) * size
  const sections = useMemo(
    () =>
      currentSlug
        ? []
        : infos.slice(start, start + size).map((info) => ({
            depth: 2,
            slug: `entry-${info.slug}`,
            value: info.title,
          })),
    [currentSlug, infos, start, size],
  )
  const activeId = useActiveSection(sections, {
    topLine: 0.34,
    highlightBeforeFirst: true,
  })

  return (
    <SectionLinks label={title} href={href}>
      {infos.map((info, index) => {
        const section = sections[index - start]
        const current = currentSlug
          ? currentSlug === info.slug
          : activeId === section?.slug
        const preloadCover =
          !section && !current && 'headerImage' in info
            ? () => preloadImage(info.headerImage)
            : undefined
        return (
          <li key={info.slug}>
            <Link
              className={sectionLinkClass}
              to={section ? `#${section.slug}` : info.url}
              onMouseEnter={preloadCover}
              onFocus={preloadCover}
              aria-current={
                current ? (section ? 'location' : 'page') : undefined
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
