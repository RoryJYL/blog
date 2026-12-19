import type { PostBadge } from '@/lib/post-utils'
import { cn } from '@/lib/tailwind-utils'

export function BadgeList({ badges }: { badges: PostBadge[] }) {
  return (
    <div
      className={cn(
        'mt-8 flex flex-wrap gap-x-4 gap-y-1',
        'text-sm text-muted-foreground',
      )}
    >
      {badges.map((badge) => (
        <span key={`${badge.name}-${badge.url}`}>
          {!badge.isPrimary && '#'}
          {badge.name}
        </span>
      ))}
    </div>
  )
}
