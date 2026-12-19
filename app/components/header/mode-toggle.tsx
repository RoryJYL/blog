import { Check, Laptop, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/tailwind-utils'

const menuItems = [
  { title: '跟随系统', value: 'system', icon: Laptop },
  { title: '总是浅色', value: 'light', icon: Sun },
  { title: '总是深色', value: 'dark', icon: Moon },
] as const

export function ModeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="切换主题"
        className={cn(
          'relative grid size-9 place-items-center',
          'rounded-[7px] text-copy transition-colors',
          'hover:bg-foreground/5 hover:text-emphasis',
          'data-[state=open]:bg-foreground/5',
        )}
      >
        <Sun
          size={17}
          strokeWidth={1.75}
          className={cn(
            'motion-safe:transition-transform',
            'dark:-rotate-90 dark:scale-0',
          )}
        />
        <Moon
          size={17}
          strokeWidth={1.75}
          className={cn(
            'absolute rotate-90 scale-0',
            'motion-safe:transition-transform',
            'dark:rotate-0 dark:scale-100',
          )}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-40 rounded-xl p-1.5 shadow-lg shadow-black/8"
      >
        {menuItems.map(({ value, title, icon: Icon }) => (
          <DropdownMenuItem
            key={value}
            className={cn(
              'min-h-10 cursor-pointer gap-2.5 rounded-lg px-2.5 sm:min-h-9',
              theme === value && 'font-semibold text-link focus:text-link',
            )}
            onSelect={() => setTheme(value)}
          >
            <Icon strokeWidth={1.75} />
            {title}
            {theme === value && (
              <Check className="ml-auto" aria-label="已选中" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
