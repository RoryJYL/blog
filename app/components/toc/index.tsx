'use client'

import { useLayoutEffect, useRef } from 'react'
import { type TocItem, useActiveSection } from '@/hooks/use-active-section'
import { cn } from '@/lib/tailwind-utils'
import { SectionLink, SectionLinks } from '../main-layout/section-links'
import './scroll-fade.css'

const indentByDepth = ['pl-0', 'pl-3', 'pl-6', 'pl-9', 'pl-12']
const depths = [2, 3, 4, 5, 6]

// 只调整目录自身，避免 scrollIntoView 连带滚动侧栏和正文。
function reveal(list: HTMLUListElement, item: HTMLElement) {
  const padding =
    Number.parseFloat(getComputedStyle(list).scrollPaddingTop) || 0
  const gap = Math.min(padding, (list.clientHeight - item.offsetHeight) / 2)
  const top = item.offsetTop - gap
  const bottom = item.offsetTop + item.offsetHeight + gap
  if (list.scrollTop > top) list.scrollTop = top
  else if (list.scrollTop + list.clientHeight < bottom) {
    list.scrollTop = bottom - list.clientHeight
  }
}

type TableOfContentsProps = {
  toc: TocItem[]
  onItemClick?: (slug: string) => void
}

export default function TableOfContents({
  toc,
  onItemClick,
}: TableOfContentsProps) {
  const activeId = useActiveSection(toc, { depths })
  const listRef = useRef<HTMLUListElement>(null)

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return

    const index = toc.findIndex((item) => item.slug === activeId)
    const active = list.children[index]
    const sync = () => {
      list.style.overscrollBehaviorY =
        list.scrollHeight > list.clientHeight ? 'contain' : ''
      if (active instanceof HTMLElement) reveal(list, active)
      else list.scrollTop = 0
    }

    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(list)
    return () => observer.disconnect()
  }, [activeId, toc])

  return (
    <SectionLinks
      label="本文目录"
      ref={listRef}
      className={cn(
        'toc-scroll relative max-h-[min(32svh,15rem)] overflow-y-auto [scrollbar-width:none]',
        'max-940:max-h-none',
      )}
      onFocus={({ currentTarget, target }) => {
        if (target.matches(':focus-visible')) reveal(currentTarget, target)
      }}
    >
      {toc.map((item) => (
        <li key={item.slug}>
          <SectionLink
            className={cn(
              'min-[941px]:py-1 min-[941px]:leading-5',
              indentByDepth[item.depth - 2],
            )}
            slug={item.slug}
            active={activeId === item.slug}
            onSelect={onItemClick}
          >
            {item.value}
          </SectionLink>
        </li>
      ))}
    </SectionLinks>
  )
}
