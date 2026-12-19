import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/tailwind-utils'

type GameListHeaderProps = {
  title: string
  switchId: string
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export function GameListHeader({
  title,
  switchId,
  label,
  checked,
  onCheckedChange,
}: GameListHeaderProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold max-560:text-[17px]">{title}</h2>
      <div className="flex items-center">
        <Switch
          id={switchId}
          checked={checked}
          onCheckedChange={onCheckedChange}
        />
        <Label
          htmlFor={switchId}
          className={cn(
            'cursor-pointer pl-2 text-[15px] leading-6 font-normal',
            'text-muted-foreground hover:text-emphasis max-560:text-sm',
          )}
        >
          {label}
        </Label>
      </div>
    </div>
  )
}

export const gameGridClass = cn(
  'grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))]',
  'gap-4 max-560:gap-3',
)

export const gameCardClass = cn(
  'flex min-w-0 overflow-hidden rounded-xl bg-muted text-left dark:bg-card',
  'transition-[background-color,box-shadow]',
  'hover:bg-foreground/8 hover:shadow-sm dark:hover:bg-foreground/10',
  'focus-visible:outline-offset-2',
)

export const gameTitleClass =
  'text-[17px] font-semibold leading-snug text-balance'
