import type React from 'react'
import { cn } from '@/lib/tailwind-utils'

export function Code({ className, ...props }: React.ComponentProps<'code'>) {
  return (
    <code
      {...props}
      className={cn(
        'before:content-none after:content-none',
        '[:not(pre)>&]:rounded-[0.3em] [:not(pre)>&]:bg-muted',
        '[:not(pre)>&]:px-[0.35em] [:not(pre)>&]:py-[0.15em]',
        '[:not(pre)>&]:font-medium',
        className,
      )}
    />
  )
}

// Shiki 在构建时把两套配色写入 pre 和 span 的 style 变量。
export function Pre({ className, ...props }: React.ComponentProps<'pre'>) {
  return (
    <pre
      {...props}
      className={cn(
        'max-w-full rounded-[4px] whitespace-pre-wrap',
        '[&.shiki]:border',
        '[&.shiki]:bg-(--shiki-light-bg)',
        '[&.shiki]:text-(--shiki-light)',
        '[&.shiki_span]:text-(--shiki-light)',
        'dark:[&.shiki]:bg-(--shiki-dark-bg)',
        'dark:[&.shiki]:text-(--shiki-dark)',
        'dark:[&.shiki_span]:text-(--shiki-dark)',
        className,
      )}
    />
  )
}
