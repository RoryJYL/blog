import type { Thought } from '@/lib/content'
import { MDXContent } from '@/lib/mdx'
import { ArticleHeading } from '../main-layout/article-heading'
import { ArticleWrapper } from '../markdown-components/article-wrapper'

type ThoughtCardProps = {
  thought: Thought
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
