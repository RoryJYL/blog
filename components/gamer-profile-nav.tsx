import { Link, useMatch } from 'react-router'
import { PlayStationIcon, SteamIcon } from '@/components/icons'
import { cn } from '@/lib/tailwind-utils'

const items = [
  {
    href: '/gamer-profile/playstation',
    label: 'PlayStation',
    icon: PlayStationIcon,
  },
  { href: '/gamer-profile/steam', label: 'Steam', icon: SteamIcon },
]

export function GamerProfileNav() {
  return (
    <nav
      className={cn(
        'grid grid-flow-col gap-1 rounded-xl bg-foreground/7 p-1',
        '[grid-area:platforms] max-560:auto-cols-fr max-560:mb-1',
      )}
      aria-label="游戏平台"
    >
      {items.map((item) => (
        <TabLink key={item.href} {...item} />
      ))}
    </nav>
  )
}

function TabLink({ href, label, icon: Icon }: (typeof items)[number]) {
  // 不能拿 pathname 做字符串相等比较：预渲染时 React Router 给 HTML 请求补了尾斜杠
  // （`/gamer-profile/playstation/`），静态 HTML 里没有高亮，而 hydration 不会修正属性差异，
  // 刷新后高亮就一直是灭的。用路由匹配器比较，SSR 和客户端才会得到同一个结果。
  const isActive = useMatch(href) !== null

  return (
    <Link
      to={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex min-h-10 items-center justify-center gap-1.5 rounded-md px-4',
        'text-[15px] font-medium text-copy transition-colors',
        'hover:bg-foreground/7 hover:text-emphasis',
        'aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground',
        'focus-visible:outline-offset-1 max-560:min-h-11 max-560:px-1',
      )}
    >
      <Icon className="size-[22px] shrink-0" />
      {label}
    </Link>
  )
}
