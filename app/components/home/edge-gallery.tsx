import {
  type KeyboardEvent,
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'
import EdgeSnow from '@/app/assets/icons/edge-snow.svg?react'
import { Spinner } from '@/components/ui/spinner'
import { preloadImage } from '@/lib/preload-image'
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
type ImageStatus = 'closed' | 'loading' | 'ready' | 'error'

function wrap(index: number) {
  return (index + views.length) % views.length
}

function original(index: number) {
  return `/edge/Fig-${index + 1}.png`
}

// 预渲染时不写死 src，避免浏览器提前加载第一张。解析首页时就选好图。
const initDrawing = `{
  let i = 0
  try { i = Number(localStorage.getItem('${STORAGE_KEY}')) } catch {}
  if (!Number.isInteger(i) || i < 0 || i >= ${views.length}) i = 0
  const img = document.currentScript.parentElement.querySelector('img')
  img.src = '/edge/Fig-' + (i + 1) + '.webp'
}`

const controlClass =
  'grid h-11 w-10.5 place-items-center text-[clamp(19px,1.5vw,24px)]'
const drawingClass = cn(
  'pointer-events-none relative isolate',
  'size-full min-h-0 min-w-0',
  'bg-white mix-blend-multiply',
  'dark:bg-black dark:mix-blend-screen',
  'after:absolute after:inset-0',
  'after:bg-drawing after:mix-blend-screen',
  'after:[transition:background-color_0.18s]',
  'dark:after:mix-blend-multiply',
  'group-hover:after:bg-emphasis',
)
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

// 单纯移除 img 不会停止下载。切图或关闭时清掉 src，避免旧请求抢占带宽。
function useDialogImage(src: string) {
  return useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return
      image.src = src
      return () => image.removeAttribute('src')
    },
    [src],
  )
}

export function EdgeGallery() {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<ImageStatus>('closed')
  const [selection, setSelection] = useState<number | null>(null)
  const index = useSyncExternalStore(
    subscribe,
    () => selection ?? readIndex(),
    () => null,
  )
  const current = index ?? 0
  const number = current + 1
  const preview = `/edge/Fig-${number}.webp`
  const src = original(current)
  const previewRef = useDialogImage(preview)
  const originalRef = useDialogImage(src)
  const view = views[current]
  const alt = index === null ? 'DualSense Edge' : `DualSense Edge ${view}`

  function loadOriginal() {
    // 重试按钮会随加载状态消失，保留浮层内的键盘焦点。
    if (status === 'error') dialog.current?.focus({ preventScroll: true })
    setStatus('loading')
  }

  async function showOriginal(image: HTMLImageElement) {
    try {
      await image.decode()
    } catch {
      if (image.isConnected) setStatus('error')
      return
    }
    // 切图或关闭后，旧图的解码结果不再有效。
    if (!image.isConnected) return
    setStatus('ready')
    preloadImage(original(wrap(current + 1)))
    preloadImage(original(wrap(current - 1)))
  }

  function move(step: number) {
    const next = wrap(current + step)
    loadOriginal()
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
          'group relative grid grid-rows-1',
          'h-[clamp(240px,23.5vw,326px)] w-full min-w-0',
          'transform-[translate(-4%,2%)]',
          'cursor-zoom-in bg-background select-none',
          'mobile:h-[clamp(158px,49vw,240px)] mobile:transform-none',
        )}
        aria-label="放大查看 DualSense Edge 设计图"
        aria-haspopup="dialog"
        title="查看设计图"
        onClick={() => {
          dialog.current?.showModal()
          loadOriginal()
        }}
      >
        <span className={cn(drawingClass, 'opacity-98 [clip-path:inset(3px)]')}>
          <img
            className={imageClass}
            suppressHydrationWarning
            src={index === null ? undefined : preview}
            alt={alt}
          />
          <noscript>
            <img
              className={imageClass}
              src="/edge/Fig-1.webp"
              alt="DualSense Edge"
            />
          </noscript>
        </span>
        {index === null && (
          <script dangerouslySetInnerHTML={{ __html: initDrawing }} />
        )}
        <EdgeSnow className="edge-snow" aria-hidden="true" />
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
        onClose={() => {
          setStatus('closed')
          trigger.current?.focus({ preventScroll: true })
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        {/* 让 showModal 先聚焦面板，按 Tab 再到关闭按钮。 */}
        <div tabIndex={-1} className="p-[clamp(14px,2.5vw,32px)] outline-none">
          <div className="flex items-center">
            <h2
              id="edge-title"
              className={cn(
                'font-[family-name:Georgia,serif] text-[21px] leading-[1.45]',
                'font-medium tracking-[-0.02em]',
              )}
            >
              DualSense <em>Edge</em>
            </h2>
            {status === 'loading' && (
              <Spinner
                className={cn(
                  'ml-3 text-muted-foreground motion-reduce:animate-none',
                  'transition-opacity delay-150 duration-100 starting:opacity-0',
                )}
                aria-label="正在加载原图"
              />
            )}
            {status === 'error' && (
              <button
                type="button"
                className="ml-3 min-h-11 text-sm text-link"
                aria-label="原图加载失败，重试原图"
                onClick={loadOriginal}
              >
                重试原图
              </button>
            )}
            <button
              type="button"
              className={cn(controlClass, 'ml-auto')}
              aria-label="关闭图纸"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div
            className={cn(
              'grid h-[min(60svh,65vw,600px)] select-none',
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
            <div key={current} className={drawingClass}>
              {(status === 'loading' || status === 'error') && (
                <img ref={previewRef} className={imageClass} alt={alt} />
              )}
              {(status === 'loading' || status === 'ready') && (
                <img
                  ref={originalRef}
                  className={cn(
                    imageClass,
                    'absolute inset-0',
                    status === 'loading' && 'invisible',
                  )}
                  alt={alt}
                  decoding="async"
                  fetchPriority="high"
                  onLoad={(event) => showOriginal(event.currentTarget)}
                  onError={() => setStatus('error')}
                />
              )}
            </div>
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
