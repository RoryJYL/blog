import { MotionConfig } from 'motion/react'
import { Outlet } from 'react-router'
import { GamerProfileNav } from '@/components/gamer-profile-nav'
import { cn } from '@/lib/tailwind-utils'

export default function GamerLayout() {
  return (
    <div
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_auto]',
        'items-center gap-6 pt-7 pb-14',
        "[grid-template-areas:'account_totals_platforms']",
        'max-lg:grid-cols-[minmax(0,1fr)_auto]',
        'max-lg:gap-y-3 max-lg:pt-(--content-top)',
        "max-lg:[grid-template-areas:'account_platforms'_'totals_totals']",
        'max-560:grid-cols-1',
        "max-560:[grid-template-areas:'platforms'_'account'_'totals']",
      )}
    >
      <GamerProfileNav />
      <MotionConfig reducedMotion="user">
        <Outlet />
      </MotionConfig>
    </div>
  )
}
