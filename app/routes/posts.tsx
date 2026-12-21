import { ListLayout } from '@/app/components/main-layout/list-layout'
import { PostCard } from '@/app/components/post-card'
import { getPosts } from '@/lib/content.server'
import { pageMeta } from '@/lib/meta'
import type { Route } from './+types/posts'

export function loader({ params }: Route.LoaderArgs) {
  return getPosts(Number(params.page ?? 1))
}

export const meta = ({ params }: Route.MetaArgs) =>
  pageMeta(`文章列表: 第 ${params.page ?? '1'} 页 | Rory's Blog`)

export default function Posts({ loaderData }: Route.ComponentProps) {
  return (
    <ListLayout basePath="/posts" {...loaderData}>
      {loaderData.items.map((post, index) => (
        <PostCard key={post.slug} post={post} isFirst={index === 0} />
      ))}
    </ListLayout>
  )
}
