import { cn } from '@/lib/tailwind-utils'

type GameAccountProps = {
  name: string
  avatarUrl: string
  online: boolean
  profileUrl?: string
}

export function GameAccount({
  name,
  avatarUrl,
  online,
  profileUrl,
}: GameAccountProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3',
        'text-[20px] leading-[1.3] font-semibold tracking-[-0.015em]',
        '[grid-area:account]',
        'max-560:gap-2 max-560:text-[17px]',
      )}
    >
      <div className="relative shrink-0">
        <img
          src={avatarUrl}
          alt=""
          width={48}
          height={48}
          className="rounded-full max-560:size-9"
        />
        {online && (
          <span
            className={cn(
              'absolute bottom-0 right-0 size-2.5',
              'rounded-full bg-emerald-500',
              'ring-2 ring-background',
            )}
          >
            <span className="sr-only">在线</span>
          </span>
        )}
      </div>
      <h1>
        {profileUrl ? (
          <a href={profileUrl} target="_blank" rel="noreferrer noopener">
            {name}
          </a>
        ) : (
          name
        )}
      </h1>
    </div>
  )
}
