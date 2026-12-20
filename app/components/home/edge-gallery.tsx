import {
  type KeyboardEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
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

const STORAGE_KEY = 'edge-gallery-index'

// 预渲染时不写死 src，避免浏览器提前加载第一张。解析首页时就选好图。
const initDrawing = `{
  let i = 0
  try { i = Number(localStorage.getItem('${STORAGE_KEY}')) } catch {}
  if (!Number.isInteger(i) || i < 0 || i >= ${views.length}) i = 0
  const img = document.currentScript.parentElement.querySelector('img')
  img.src = '/edge/Fig-' + (i + 1) + '.png'
}`

const controlClass =
  'grid h-11 w-10.5 place-items-center text-[clamp(19px,1.5vw,24px)]'
const imageClass = cn(
  'size-full object-contain [&:not([src])]:hidden',
  'filter-[invert(1)_brightness(2.4)_invert(1)]',
  'dark:filter-[invert(1)_brightness(2.35)]',
)

// 只在进入首页时恢复选择，后续切图由本页状态接管。
const subscribe = () => () => {}

function readIndex() {
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY))
    return views[saved] ? saved : 0
  } catch {
    return 0
  }
}

export function EdgeGallery() {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [selection, setSelection] = useState<number | null>(null)
  const index = useSyncExternalStore(
    subscribe,
    () => selection ?? readIndex(),
    () => null,
  )
  const current = index ?? 0
  const number = current + 1
  const src = `/edge/Fig-${number}.png`
  const view = views[current]
  const alt = index === null ? 'DualSense Edge' : `DualSense Edge ${view}`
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
        className={imageClass}
        suppressHydrationWarning
        src={index === null ? undefined : src}
        alt={alt}
      />
      <noscript>
        <img
          className={imageClass}
          src="/edge/Fig-1.png"
          alt="DualSense Edge"
        />
      </noscript>
    </span>
  )

  function move(step: number) {
    const next = (current + step + views.length) % views.length
    setSelection(next)
    try {
      localStorage.setItem(STORAGE_KEY, String(next))
    } catch {
      // 无法保存时仍可在当前页面切图。
    }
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
        title="查看设计图"
        onClick={() => dialog.current?.showModal()}
      >
        {drawing}
        {index === null && (
          <script dangerouslySetInnerHTML={{ __html: initDrawing }} />
        )}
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
          <div
            className={cn(
              'grid grid-cols-[1fr_auto_1fr] items-center',
              'mt-3 border-t pt-2',
              'text-[14px] text-muted-foreground',
            )}
          >
            <a
              className="flex min-h-11 items-center justify-self-start"
              href="https://patents.google.com/patent/USD1089415S1/en"
              target="_blank"
              rel="noreferrer"
            >
              US D1,089,415 S
            </a>
            <span
              className="tabular-nums"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="sr-only">{view} </span>
              {number} / {views.length}
            </span>
            <a
              className={cn(controlClass, 'justify-self-end')}
              href={src}
              download={`Edge-Fig-${number}.png`}
              aria-label="保存原图"
              title="保存原图"
            >
              <Download />
            </a>
          </div>
        </div>
      </dialog>
    </>
  )
}
