import type { ReactNode } from 'react'

type DetailItemProps = {
  title: string
  description: string
  iconUrl: string
  loading: 'eager' | 'lazy'
  date?: string
  children: ReactNode
}

export function DetailItem({
  title,
  description,
  iconUrl,
  loading,
  date,
  children,
}: DetailItemProps) {
  return (
    <div className="flex w-full gap-3 sm:gap-4">
      {iconUrl ? (
        <img
          src={iconUrl}
          loading={loading}
          alt={title}
          width={200}
          height={200}
          className="size-12 sm:size-20 shrink-0 rounded object-cover"
        />
      ) : (
        <div className="size-12 sm:size-20 shrink-0 rounded bg-secondary" />
      )}
      <div className="flex min-w-0 flex-col justify-between flex-1">
        <div className="flex flex-col">
          <div className="font-medium">{title}</div>
          <div className="text-sm text-muted-foreground">{description}</div>
        </div>
        <div className="text-sm text-muted-foreground">
          {date?.split('T')[0]}
        </div>
      </div>
      {children}
    </div>
  )
}
