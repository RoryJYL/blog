import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { preloadImage } from '@/lib/preload-image'
import { cn } from '@/lib/tailwind-utils'

type AdjacentItem = {
  title: string
  url: string
  headerImage?: string | null
}

type AdjacentNavProps = {
  previous?: AdjacentItem
  next?: AdjacentItem
}

export function AdjacentNav({ previous, next }: AdjacentNavProps) {
  const navRef = useRef<HTMLElement>(null)
  const previousCover = previous?.headerImage
  const nextCover = next?.headerImage

  useEffect(() => {
    const nav = navRef.current
    if (!nav || (!previousCover && !nextCover)) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return

        observer.disconnect()
        preloadImage(previousCover)
        preloadImage(nextCover)
      },
      { rootMargin: '0px 0px 400px 0px' },
    )

    observer.observe(nav)
    return () => observer.disconnect()
  }, [previousCover, nextCover])

  if (!previous && !next) {
    return null
  }

  return (
    <nav ref={navRef} className="mt-12 border-t pt-6 grid gap-6 sm:grid-cols-2">
      {previous ? (
        <AdjacentLink item={previous} direction="previous" />
      ) : (
        <div className="hidden sm:block" />
      )}
      {next ? (
        <AdjacentLink item={next} direction="next" />
      ) : (
        <div className="hidden sm:block" />
      )}
    </nav>
  )
}

function AdjacentLink({
  item,
  direction,
}: {
  item: AdjacentItem
  direction: 'previous' | 'next'
}) {
  const isPrevious = direction === 'previous'

  return (
    <Link
      to={item.url}
      className={cn(
        'group text-copy transition-colors hover:text-emphasis',
        !isPrevious && 'sm:text-right',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-1 text-xs text-muted-foreground',
          !isPrevious && 'sm:justify-end',
        )}
      >
        {isPrevious && <ArrowLeft className="size-3.5" />}
        <span>{isPrevious ? '上一篇' : '下一篇'}</span>
        {!isPrevious && <ArrowRight className="size-3.5" />}
      </div>
      <div className="mt-2 text-[15px]">{item.title}</div>
    </Link>
  )
}
