import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Post } from '@/.velite'
import { MDXContent } from '@/lib/mdx'
import { cn } from '@/lib/tailwind-utils'
import { ArticleHeading } from '../main-layout/article-heading'
import { ArticleWrapper } from '../markdown-components/article-wrapper'

type PostCardProps = {
  post: Pick<
    Post,
    | 'slug'
    | 'title'
    | 'url'
    | 'displayDate'
    | 'category'
    | 'headerImage'
    | 'headerImageSize'
    | 'intro'
  >
  isFirst?: boolean
}

export function PostCard({ post, isFirst = false }: PostCardProps) {
  const { headerImage, title, url, intro } = post

  return (
    <article id={`entry-${post.slug}`}>
      <ArticleHeading item={post} href={url} />
      {headerImage && (
        <Link to={url} tabIndex={-1} className="block">
          <img
            className={cn(
              'mt-4.5 mb-4 h-auto w-full',
              'rounded-[8px] bg-muted',
              'mobile:mt-3.75 mobile:mb-3',
            )}
            src={headerImage}
            {...post.headerImageSize}
            alt={title}
            loading={isFirst ? 'eager' : 'lazy'}
          />
        </Link>
      )}
      <ArticleWrapper>
        <MDXContent code={intro} />
      </ArticleWrapper>
      <Link
        className={cn(
          'mt-1 -mb-2 inline-flex items-center gap-1.75 py-2',
          'text-[15px] leading-[1.6] text-muted-foreground',
          'hover:text-emphasis',
          'mobile:mt-0 mobile:min-h-10.5 mobile:text-[14px]',
        )}
        to={url}
        aria-label={`阅读全文，${title}`}
      >
        阅读全文 <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  )
}
