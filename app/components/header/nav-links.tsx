import { Link, useLocation } from 'react-router'
import { cn } from '@/lib/tailwind-utils'

export type NavLink = {
  title: string
  href: string
  /** 该导航项对应的路径前缀：列表页和详情页路径不一定同构（/posts 与 /post/<slug>） */
  matchPrefixes: string[]
}

export const navLinks: NavLink[] = [
  {
    title: '首页',
    href: '/',
    matchPrefixes: ['/'],
  },
  {
    title: '絮语',
    href: '/thoughts',
    matchPrefixes: ['/thoughts', '/thought'],
  },
  {
    title: '文章',
    href: '/posts',
    matchPrefixes: ['/posts', '/post'],
  },
  {
    title: '游戏',
    href: '/gamer-profile/playstation',
    matchPrefixes: ['/gamer-profile'],
  },
]

export function isNavLinkActive(link: NavLink, pathname: string) {
  return link.matchPrefixes.some((prefix) =>
    prefix === '/'
      ? pathname === '/'
      : pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

const currentPageBackground =
  'aria-[current=page]:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]'

const navLinkClass = cn(
  'flex min-h-9 min-w-12.5 items-center justify-center',
  'rounded-[7px] text-[15px] whitespace-nowrap text-muted-foreground',
  '[transition:color_0.15s,background-color_0.15s]',
  'hover:text-emphasis',
  currentPageBackground,
  'aria-[current=page]:font-semibold aria-[current=page]:text-foreground',
  'mobile:min-h-11.5 mobile:justify-start mobile:rounded-lg mobile:px-3',
  'mobile:focus-visible:-outline-offset-2',
)

export function NavLinks({ onSelect }: { onSelect?: () => void }) {
  const { pathname } = useLocation()
  return navLinks.map((link) => (
    <Link
      key={link.href}
      to={link.href}
      reloadDocument={pathname === '/404'}
      onClick={onSelect}
      aria-current={isNavLinkActive(link, pathname) ? 'page' : undefined}
      className={navLinkClass}
    >
      {link.title}
    </Link>
  ))
}
