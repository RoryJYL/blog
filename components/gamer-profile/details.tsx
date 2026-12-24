import { type ReactNode, useRef } from 'react'
import {
  type MotionStyle,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react'
import { CloseCircleIcon } from '@/components/icons'
import { cn } from '@/lib/tailwind-utils'
import './scrollbar.css'

type GameDialogProps = {
  layoutId: string
  title: string
  onDismiss: () => void
  children: ReactNode
}

// 退出动画结束后再关闭原生弹窗，浏览器会把焦点还给触发卡片。
function showDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return
  dialog.showModal()
  return () => dialog.close()
}

export function GameDialog({
  layoutId,
  title,
  onDismiss,
  children,
}: GameDialogProps) {
  const reduceMotion = useReducedMotion()

  return (
    <dialog
      ref={showDialog}
      aria-label={title}
      data-scroll-lock=""
      className={cn(
        'fixed inset-0 size-full max-h-none max-w-none open:grid place-items-center',
        'bg-transparent text-inherit backdrop:bg-transparent',
      )}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 bg-black/50"
      />
      {/* 让 showModal 先聚焦面板，关闭按钮仍是第一个 Tab 停靠点。 */}
      <motion.div
        layoutId={layoutId}
        tabIndex={-1}
        className={cn(
          'relative flex h-[85%] max-h-[972px] w-[95%] max-w-125 flex-col md:h-[90%]',
          'overflow-hidden rounded-xl bg-secondary outline-none',
        )}
      >
        {/* 按钮跟随面板缩放。单独做 layout 会让它越过右边界，WebKit 聚焦时会横滚整个面板。 */}
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduceMotion ? 0 : 0.2, duration: 0.15 }}
          exit={{ opacity: 0, transition: { duration: 0.05 } }}
          aria-label="关闭游戏详情"
          className="absolute top-2 right-2 z-100 size-7 rounded-full"
          onClick={onDismiss}
        >
          <CloseCircleIcon className="size-full" />
        </motion.button>
        {children}
      </motion.div>
    </dialog>
  )
}

type GameDetailsProps = {
  heroHeight: number
  children: ReactNode
}

export function GameDetails({ heroHeight, children }: GameDetailsProps) {
  const container = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll({ container })
  // 遮罩终点始终跟随头图底边，标题内边距使用同一滚动进度。
  const progress = useTransform(scrollY, [0, heroHeight], [0, 1])
  const stop = useTransform(
    progress,
    (value) => `${heroHeight * (1 - value)}px`,
  )
  const exit = { opacity: 0, transition: { duration: 0.1 } }

  // 遮罩随卡片缩放。滚动区保持最终尺寸，由卡片边界逐渐露出内容。
  return (
    <>
      <motion.div
        exit={exit}
        style={{ '--fade-stop': stop } as MotionStyle}
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(transparent,var(--secondary)_var(--fade-stop))]"
      />
      <motion.div
        ref={container}
        layout
        exit={exit}
        style={{ '--hero-progress': progress } as MotionStyle}
        className="game-details-scroll relative flex-1 overflow-x-hidden overflow-y-auto px-4 pb-4"
      >
        {children}
      </motion.div>
    </>
  )
}
