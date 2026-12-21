import type { Thought } from '@/.velite'
import { MDXContent } from '@/lib/mdx'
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
    </article>
  )
}
