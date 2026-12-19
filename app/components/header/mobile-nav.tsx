import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { useOutsideClick } from '@/hooks/use-outside-click'
import { cn } from '@/lib/tailwind-utils'
import { NavLinks } from './nav-links'

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const duration = reduceMotion ? 0 : 0.2

  useOutsideClick(containerRef, () => setOpen(false))

  useEffect(() => {
    if (!open) return
    const desktop = window.matchMedia('(width > 750px)')
    const close = () => setOpen(false)
    const onFocusIn = (event: FocusEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      close()
      containerRef.current?.querySelector('button')?.focus()
    }
    desktop.addEventListener('change', close)
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      desktop.removeEventListener('change', close)
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="hidden mobile:-me-3 mobile:block">
      <Button
        className="size-11 hover:bg-transparent [&_svg]:size-5"
        variant="ghost"
        size="icon"
        aria-label={open ? '关闭导航菜单' : '打开导航菜单'}
        aria-expanded={open}
        aria-controls={open ? 'mobile-nav' : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X /> : <Menu />}
      </Button>
      <AnimatePresence>
        {open && (
          <div
            data-scroll-lock=""
            className={cn(
              'fixed inset-x-0 top-(--header-height) bottom-0',
              'overflow-hidden',
            )}
          >
            <motion.button
              type="button"
              className={cn(
                'absolute inset-0 touch-none',
                'bg-[#080a0e]/55 backdrop-blur-[4px]',
              )}
              tabIndex={-1}
              aria-label="收起导航菜单"
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration }}
            />
            <motion.nav
              id="mobile-nav"
              aria-label="主导航"
              className={cn(
                'relative max-h-full overflow-y-auto overscroll-contain',
                'border-b bg-background',
                'px-4 py-3',
              )}
              initial={{ y: '-100%' }}
              animate={{
                y: 0,
                transition: { duration, ease: [0.25, 0.6, 0.4, 1] },
              }}
              exit={{ y: '-100%', transition: { duration, ease: 'easeOut' } }}
            >
              <NavLinks onSelect={() => setOpen(false)} />
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
