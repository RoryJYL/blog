import { AdjacentNav } from '@/app/components/adjacent-nav'
import { Comments } from '@/app/components/comments'
import MainLayout from '@/app/components/main-layout'
import { PostList } from '@/app/components/post-list'
import { ThoughtCard } from '@/app/components/thought-card'
import { getThought } from '@/lib/content.server'
import { pageMeta } from '@/lib/meta'
import type { Route } from './+types/thought'

export function loader({ params }: Route.LoaderArgs) {
  return getThought(params.slug)
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  pageMeta(
    loaderData
      ? `${loaderData.thought.title} | Rory's Blog`
      : "页面不存在 | Rory's blog",
  )

export default function Thought({ loaderData }: Route.ComponentProps) {
  const { thought, links, previous, next } = loaderData
  return (
    <MainLayout
      right={
        <PostList
          basePath="/thoughts"
          links={links}
          currentSlug={thought.slug}
        />
      }
      main={
        <>
          <ThoughtCard thought={thought} />
          <AdjacentNav previous={previous} next={next} />
          {import.meta.env.VITE_COMMENTS_ENABLED === 'true' && (
            <Comments
              key={thought.commentPath}
              path={thought.commentPath}
              title="回应"
            />
          )}
        </>
      }
    />
  )
}
