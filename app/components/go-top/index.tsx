'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronUp, TextAlignJustify } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import type { TocItem } from '@/hooks/use-active-section'
import { cn } from '@/lib/tailwind-utils'
import TableOfContents from '../toc'

type GoTopProps = {
  toc?: TocItem[]
}

export default function GoTop({ toc }: GoTopProps) {
  const [open, setOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    // 浮动按钮低于吸顶导航，打开移动菜单时由遮罩覆盖。
    <div className={cn('fixed bottom-4 right-3 z-1 space-y-2')}>
      {!!toc?.length && (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="打开文章目录"
              className={cn(
                'min-[941px]:hidden cursor-pointer p-0',
                'flex items-center justify-center w-10 h-10',
                'bg-secondary rounded shadow-sm',
                'text-muted-foreground hover:text-emphasis transition-colors',
              )}
            >
              <TextAlignJustify className="h-6 w-6" aria-hidden="true" />
            </button>
          </SheetTrigger>
          <SheetContent
            ref={sheetRef}
            side="bottom"
            className="max-h-[70vh]"
            onOpenAutoFocus={(event) => {
              // Radix 默认跳过链接，会直接聚焦关闭按钮。
              const firstLink = sheetRef.current?.querySelector('a')
              if (!firstLink) return
              event.preventDefault()
              firstLink.focus({ preventScroll: true })
            }}
          >
            <SheetHeader className="sr-only">
              <SheetTitle>文章目录</SheetTitle>
              <SheetDescription>文章目录</SheetDescription>
            </SheetHeader>
            {/* p-2 给 focus ring 留空间，overflow 会裁剪外扩的 ring */}
            <div className="max-h-[calc(70vh-3rem)] overflow-y-auto p-2">
              <TableOfContents toc={toc} onItemClick={() => setOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
      )}
      <button
        type="button"
        aria-label="回到顶部"
        aria-hidden={!showTop}
        tabIndex={showTop ? 0 : -1}
        onClick={() => window.scrollTo(0, 0)}
        className={cn(
          'flex items-center justify-center w-10 h-10',
          'bg-secondary rounded shadow-sm',
          'text-muted-foreground hover:text-emphasis',
          'transition-[opacity,color] duration-200',
          showTop ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
      >
        <ChevronUp className="h-6 w-6" />
      </button>
    </div>
  )
}
