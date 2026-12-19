import PS4Icon from '@/app/assets/icons/ps4.svg?react'
import PS5Icon from '@/app/assets/icons/ps5.svg?react'
import type { Platform } from '@/lib/playstation-types'
import { cn } from '@/lib/tailwind-utils'

interface PlatformIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  platform: Platform
}

export function PlatformIcon({
  platform,
  className,
  ...props
}: PlatformIconProps) {
  const platformKey = platform.split(',')[0]

  const iconMap: Record<string, React.ReactNode> = {
    PS4: <PS4Icon className="h-full" />,
    PS5: <PS5Icon className="h-full" />,
  }

  const LogoIcon = iconMap[platformKey]

  if (!LogoIcon) {
    return null
  }

  return (
    <span className={cn('p-1 w-10', className)} {...props}>
      {LogoIcon}
    </span>
  )
}
