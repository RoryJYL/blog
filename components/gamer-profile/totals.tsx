import type { ReactNode } from 'react'
import { cn } from '@/lib/tailwind-utils'

export function GameTotals({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-5 gap-y-2',
        'border-l pl-6',
        'text-[19px] font-medium text-copy tabular-nums',
        '[grid-area:totals]',
        '[&_svg]:size-[1.3em]',
        'max-lg:mb-2 max-lg:border-0 max-lg:pl-0',
        'max-560:gap-x-3.5 max-560:text-[17px]',
        'max-359:gap-x-2.25 max-359:text-[16px]',
      )}
    >
      {children}
    </div>
  )
}
