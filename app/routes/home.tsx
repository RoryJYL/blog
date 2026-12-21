import { ArrowRight, Mail } from 'lucide-react'
import { Link, useLoaderData } from 'react-router'
import { EdgeGallery } from '@/app/components/home/edge-gallery'
import { GithubIcon, SteamIcon } from '@/components/icons'
import { getRecentUpdates } from '@/lib/content.server'
import { pageMeta } from '@/lib/meta'
import { cn } from '@/lib/tailwind-utils'

export const meta = () =>
  pageMeta("首页 | Rory's blog", 'Rory的个人博客，记录生活和技术。')

export function loader() {
  return getRecentUpdates()
}

export default function Home() {
  return (
    <div
      className={cn(
        'leading-[normal]',
        '[&_em]:font-display [&_em]:font-normal',
        '[&_em]:tracking-[-0.035em]',
        '[&_svg]:stroke-[1.6]',
      )}
    >
      <section
        className={cn(
          'grid min-h-[clamp(320px,30vw,428px)]',
          'grid-cols-[1fr_1fr] items-center',
          'mobile:grid-cols-[1fr] mobile:gap-4',
          'mobile:pt-(--content-top) mobile:pb-5',
        )}
      >
        <Bio />
        <EdgeGallery />
      </section>
      <RecentUpdates />
    </div>
  )
}

const socialLinks = [
  { title: 'GitHub', href: 'https://github.com/RoryJYL', icon: GithubIcon },
  {
    title: 'Steam',
    href: 'https://steamcommunity.com/id/RoryJi',
    icon: SteamIcon,
  },
  { title: 'Email', href: 'mailto:rory@rorytech.com', icon: Mail },
]

function Bio() {
  return (
    <div className="pt-2 mobile:pt-0">
      <h1
        className={cn(
          'text-[clamp(38px,4.5vw,60px)] leading-[1.16]',
          'font-semibold tracking-[-0.01em] whitespace-nowrap',
          'mobile:text-[clamp(32px,9.8vw,48px)]',
        )}
      >
        Hello, I’m <em className="text-link">Rory.</em>
      </h1>
      <p
        className={cn(
          'mt-5.5 mb-6',
          'text-[clamp(16px,1.5vw,19px)] leading-[1.74] tracking-[0.035em]',
          'mobile:mt-4 mobile:mb-2.75',
          'mobile:text-[clamp(15px,4vw,17px)]',
        )}
      >
        我是个爱打游戏的软件工程师。
        <br />
        这里有一些知识，也有我的碎碎念。
      </p>
      <div
        className={cn(
          'flex items-center gap-[clamp(22px,2.6vw,34px)]',
          'text-[16px]',
          'mobile:flex-wrap mobile:gap-[clamp(14px,6.5vw,32px)]',
          'mobile:text-[15px]',
        )}
      >
        {socialLinks.map(({ title, href, icon: Icon }) => (
          <a
            className={cn(
              'flex min-h-11 items-center gap-[0.52em]',
              'text-copy hover:text-emphasis',
              'mobile:gap-[0.36em]',
            )}
            key={href}
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            <Icon className="size-[1.2em]" /> {title}
          </a>
        ))}
      </div>
    </div>
  )
}

function RecentUpdates() {
  const updates = useLoaderData<typeof loader>()
  if (!updates.length) return null

  return (
    <section aria-labelledby="latest">
      <h2
        id="latest"
        className={cn(
          'border-b pb-3.5',
          'text-[21px] leading-[1.45] font-medium tracking-[0.025em]',
          'mobile:pb-2.5 mobile:text-[18px]',
        )}
      >
        最近更新
      </h2>
      <ul>
        {updates.map(({ type, title, url, displayDate }) => (
          <li key={url}>
            <Link
              className={cn(
                'group grid min-h-15.5',
                'grid-cols-[clamp(70px,7vw,92px)_minmax(0,1fr)_auto_auto]',
                'items-center border-b py-3',
                'text-[clamp(16px,1.4vw,18px)] leading-[1.45]',
                'text-copy hover:text-emphasis',
                'mobile:grid-cols-[1fr_auto] mobile:gap-x-3 mobile:gap-y-1.5',
                'mobile:py-3.5 mobile:text-[16px]',
              )}
              to={url}
            >
              <span
                className={cn(
                  'text-[0.9em] text-muted-foreground',
                  'mobile:row-start-1 mobile:text-[13px]',
                )}
              >
                {type}
              </span>
              <strong
                className={cn(
                  'font-medium tracking-[0.01em]',
                  'mobile:col-span-full mobile:row-start-2 mobile:pr-8',
                )}
              >
                {title}
              </strong>
              <time
                className={cn(
                  'ml-4.5 text-[14px] text-muted-foreground tabular-nums',
                  'mobile:col-start-2 mobile:row-start-1',
                  'mobile:ml-0 mobile:text-[13px]',
                )}
                dateTime={displayDate}
              >
                {displayDate.replaceAll('-', '.')}
              </time>
              <ArrowRight
                aria-hidden="true"
                className={cn(
                  'ml-5.5 size-[1.2em]',
                  'mobile:col-start-2 mobile:row-start-2',
                  'mobile:w-4.5 mobile:justify-self-end',
                  'motion-safe:transition-transform motion-safe:duration-200',
                  'motion-safe:ease-[ease]',
                  'motion-safe:group-hover:translate-x-1',
                  'motion-safe:group-focus-visible:translate-x-1',
                )}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
