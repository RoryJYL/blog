import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { LoaderCircle, PenLine, RefreshCw, TriangleAlert } from 'lucide-react'
import type { Restored } from '@/lib/comment-draft'
import { type CommentPage, draftKey, readComments } from '@/lib/comments'
import { cn } from '@/lib/tailwind-utils'

type Props = { path: string; title: '评论' | '回应' }

class CommentBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <button
        className="col-span-full mt-4 w-fit text-link"
        type="button"
        onClick={() => this.setState({ failed: false })}
      >
        加载失败，重试
      </button>
    )
  }
}

export function Comments(props: Props) {
  return (
    <section
      id="comments"
      aria-labelledby="comment-title"
      className={cn(
        'mt-8 grid grid-cols-[1fr_auto] items-center border-t pt-6.5',
        'scroll-mt-[calc(var(--header-height)+var(--content-top))]',
        'text-[15px] leading-[1.6] text-copy mobile:mt-6.5 mobile:pt-5',
        '[--quiet:color-mix(in_srgb,var(--muted-foreground)_94%,var(--background))]',
        '[&_button:disabled]:cursor-default',
      )}
    >
      <h2
        id="comment-title"
        className="flex min-h-9 items-center text-[21px] leading-normal font-semibold tracking-[-0.015em] text-foreground mobile:min-h-11 mobile:text-[19px]"
      >
        {props.title}
      </h2>
      <CommentBoundary>
        <Content {...props} />
      </CommentBoundary>
    </section>
  )
}

export function WriteButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-9 w-fit items-center gap-1.75 text-[14px] font-medium text-link hover:text-emphasis mobile:min-h-11 max-[481px]:gap-1.25"
    >
      <PenLine size={16} strokeWidth={1.8} aria-hidden />
      {children}
    </button>
  )
}

type Loaded = {
  Thread: typeof import('./thread').default
  initial: CommentPage
  restored?: Restored
}

function observe(start: () => void) {
  const section = document.getElementById('comments')!
  let idle: number | undefined
  let timer: number | undefined
  let observer: IntersectionObserver | undefined
  // 让 StrictMode 首次清理先完成，直达锚点时跳过观察和空闲等待。
  if (location.hash === '#comments' || !window.IntersectionObserver) {
    timer = window.setTimeout(start, 0)
  } else {
    let initial = true
    observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          initial = false
          return
        }
        observer?.disconnect()
        if (
          !initial ||
          entry.boundingClientRect.top >= window.innerHeight ||
          location.hash === '#comments'
        ) {
          start()
        } else if (window.requestIdleCallback) {
          idle = window.requestIdleCallback(start, { timeout: 500 })
        } else {
          timer = window.setTimeout(start, 50)
        }
      },
      { rootMargin: '0px 0px 600px' },
    )
    observer.observe(section)
  }
  return () => {
    observer?.disconnect()
    if (idle !== undefined) window.cancelIdleCallback(idle)
    clearTimeout(timer)
  }
}

function returning() {
  try {
    return !!sessionStorage.getItem(draftKey)
  } catch {
    return false
  }
}

function Content({ path, title }: Props) {
  const request = useRef<AbortController | null>(null)
  const [status, setStatus] = useState<Loaded | 'pending' | 'failed'>()
  const [write, setWrite] = useState(false)

  const start = useCallback(async () => {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setStatus('pending')
    try {
      const [{ default: Thread }, initial, drafts] = await Promise.all([
        import('./thread'),
        readComments(path, 1, controller.signal),
        returning() ? import('@/lib/comment-draft') : null,
      ])
      const result = drafts
        ? await drafts.restore(path, initial, controller.signal)
        : { initial }
      if (!controller.signal.aborted) setStatus({ Thread, ...result })
    } catch {
      if (controller.signal.aborted) return
      controller.abort()
      request.current = null
      setStatus('failed')
    }
  }, [path])

  useEffect(() => {
    const stop = observe(start)
    return () => {
      stop()
      request.current?.abort()
      request.current = null
    }
  }, [start])

  if (typeof status === 'object') {
    return (
      <status.Thread
        path={path}
        title={title}
        initial={status.initial}
        restored={status.restored}
        autoWrite={write}
      />
    )
  }

  return (
    <>
      <WriteButton
        onClick={() => {
          setWrite(true)
          start()
        }}
      >
        写{title}
      </WriteButton>
      <div
        aria-live="polite"
        className="col-span-full mt-4.5 flex min-h-9 items-center gap-2 text-sm text-muted-foreground"
      >
        {status === 'pending' && (
          <>
            <LoaderCircle size={16} className="motion-safe:animate-spin" />
            正在加载{title}…
          </>
        )}
        {status === 'failed' && (
          <>
            <TriangleAlert size={16} />
            {title}加载失败
            <button
              type="button"
              onClick={start}
              className="ml-1 flex min-h-9 items-center gap-1.5 font-medium text-link hover:text-emphasis mobile:min-h-11"
            >
              <RefreshCw size={16} />
              重试
            </button>
          </>
        )}
      </div>
    </>
  )
}
