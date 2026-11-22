import type React from 'react'
import { cn } from '@/lib/tailwind-utils'

/**
 * 代码高亮由构建期的 Shiki 完成，这里只负责把属性原样透传。
 *
 * 注意：Shiki 会把 `--shiki-light` / `--shiki-dark` 这些 CSS 变量写在
 * `<pre>` 的 style 上，组件吞掉 className/style 高亮就会失效。
 */
export function Code({ className, ...props }: React.ComponentProps<'code'>) {
  return <code {...props} className={className} />
}

export function Pre({ className, ...props }: React.ComponentProps<'pre'>) {
  return <pre {...props} className={cn('whitespace-pre-wrap', className)} />
}
