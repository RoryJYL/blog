import { type KeyboardEvent, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'
import { cn } from '@/lib/tailwind-utils'

const views = [
  '正面透视图',
  '背面透视图',
  '正视图',
  '后视图',
  '左视图',
  '右视图',
  '俯视图',
  '仰视图',
]

const controlClass =
  'grid h-11 w-10.5 place-items-center text-[clamp(19px,1.5vw,24px)]'
const sourceLinkClass = 'flex min-h-11 items-center gap-[0.52em]'

export function EdgeGallery() {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const number = index + 1
  const src = `/edge/Fig-${number}.png`
  const view = views[index]
  const alt = `DualSense Edge ${view}`
  const drawing = (
    <span
      className={cn(
        'pointer-events-none relative isolate',
        'size-full min-h-0 min-w-0',
        'bg-white mix-blend-multiply',
        'dark:bg-black dark:mix-blend-screen',
        'after:absolute after:inset-0',
        'after:bg-drawing after:mix-blend-screen',
        'after:[transition:background-color_0.18s]',
        'dark:after:mix-blend-multiply',
        'group-hover:after:bg-emphasis',
      )}
    >
      <img
        className={cn(
          'size-full object-contain',
          'filter-[invert(1)_brightness(2.4)_invert(1)]',
          'dark:filter-[invert(1)_brightness(2.35)]',
        )}
        src={src}
        alt={alt}
      />
    </span>
  )

  function move(step: number) {
    setIndex((current) => (current + step + views.length) % views.length)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft') move(-1)
    if (event.key === 'ArrowRight') move(1)
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={cn(
          'group grid grid-rows-1',
          'h-[clamp(240px,23.5vw,326px)] w-full min-w-0',
          'transform-[translate(-4%,2%)]',
          'cursor-zoom-in bg-background',
          '*:opacity-98 *:[clip-path:inset(3px)]',
          'mobile:h-[clamp(158px,49vw,240px)] mobile:transform-none',
        )}
        aria-label="放大查看 DualSense Edge 设计图"
        aria-haspopup="dialog"
        title="查看八张设计图"
        onClick={() => dialog.current?.showModal()}
      >
        {drawing}
      </button>
      <dialog
        ref={dialog}
        className={cn(
          'm-auto max-h-[94svh] w-[min(870px,94vw)] max-w-full',
          'border bg-background text-foreground',
          'backdrop:bg-[#090d15bc]',
          '[&_svg]:size-[1.2em]',
        )}
        aria-labelledby="edge-title"
        onKeyDown={onKeyDown}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        <div className="p-[clamp(14px,2.5vw,32px)]">
          <div className="flex items-center justify-between">
            <h2
              id="edge-title"
              className={cn(
                'font-[family-name:Georgia,serif] text-[21px] leading-[1.45]',
                'font-medium tracking-[-0.02em]',
              )}
            >
              DualSense <em>Edge</em>
            </h2>
            <button
              type="button"
              className={controlClass}
              aria-label="关闭图纸"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div
            className={cn(
              'grid h-[min(60svh,65vw,600px)]',
              'grid-cols-[44px_1fr_44px] grid-rows-1 items-center',
            )}
          >
            <button
              type="button"
              className={controlClass}
              aria-label="上一张"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            {drawing}
            <button
              type="button"
              className={controlClass}
              aria-label="下一张"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <p className="py-4.5 text-center text-[16px]" aria-live="polite">
            <span className="mx-3 text-link">FIG. {number}</span> {view}{' '}
            <small className="mx-3 text-muted-foreground">
              {number} / {views.length}
            </small>
          </p>
          <div
            className={cn(
              'flex items-center justify-between',
              'border-t pt-2',
              'text-[14px] text-muted-foreground',
            )}
          >
            <a
              className={sourceLinkClass}
              href="https://patents.google.com/patent/USD1089415S1/en"
              target="_blank"
              rel="noreferrer"
            >
              US D1,089,415 S
            </a>
            <a
              className={sourceLinkClass}
              href={src}
              download={`Edge-Fig-${number}.png`}
            >
              <Download /> 保存原图
            </a>
          </div>
        </div>
      </dialog>
    </>
  )
}
