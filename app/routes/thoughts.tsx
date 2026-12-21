import { ListLayout } from '@/app/components/main-layout/list-layout'
import { ThoughtCard } from '@/app/components/thought-card'
import { getThoughts } from '@/lib/content.server'
import { pageMeta } from '@/lib/meta'
import type { Route } from './+types/thoughts'

export function loader({ params }: Route.LoaderArgs) {
  return getThoughts(Number(params.page ?? 1))
}

export const meta = ({ params }: Route.MetaArgs) =>
  pageMeta(`絮语列表: 第 ${params.page ?? '1'} 页 | Rory's Blog`)

export default function Thoughts({ loaderData }: Route.ComponentProps) {
  return (
    <ListLayout basePath="/thoughts" {...loaderData}>
      {loaderData.items.map((thought) => (
        <ThoughtCard key={thought.slug} thought={thought} href={thought.url} />
      ))}
    </ListLayout>
  )
}
