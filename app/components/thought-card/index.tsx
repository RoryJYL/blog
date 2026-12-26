import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import type { Thought } from '@/.velite'
import { MDXContent } from '@/lib/mdx'
import { cn } from '@/lib/tailwind-utils'
import { ArticleHeading } from '../main-layout/article-heading'
import { ArticleWrapper } from '../markdown-components/article-wrapper'

type ThoughtCardProps = {
  thought: Pick<Thought, 'slug' | 'title' | 'displayDate' | 'code'> &
    Partial<Pick<Thought, 'readingTime'>>
  href?: string
}

export function ThoughtCard({ thought, href }: ThoughtCardProps) {
  return (
    <article id={href ? `entry-${thought.slug}` : 'content'}>
      <ArticleHeading item={thought} href={href} />
      <ArticleWrapper>
        <MDXContent code={thought.code} />
      </ArticleWrapper>
      {href && import.meta.env.VITE_COMMENTS_ENABLED === 'true' && (
        <Link
          to={`${href}#comments`}
          aria-label={`回应《${thought.title}》`}
          className={cn(
            'mt-3.25 -mb-1.5 flex min-h-9 w-fit items-center gap-1.75',
            'text-sm font-medium text-muted-foreground hover:text-link',
            'mobile:mt-1.75 mobile:-mb-2.25 mobile:min-h-11 max-[481px]:gap-1.25',
          )}
        >
          <MessageCircle size={16} strokeWidth={1.8} aria-hidden />
          回应
        </Link>
      )}
    </article>
  )
}
