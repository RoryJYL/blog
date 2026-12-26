import type { ComponentProps } from 'react'
import { cn } from '@/lib/tailwind-utils'

export function InputGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      role="group"
      data-slot="input-group"
      className={cn(
        'flex min-w-0 items-center rounded-lg border border-border bg-background text-sm transition-colors',
        'focus-within:border-link/60',
        className,
      )}
      {...props}
    />
  )
}

export function InputGroupInput({
  className,
  ...props
}: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input-group-control"
      className={cn(
        'h-full w-0 min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none mobile:text-base',
        className,
      )}
      {...props}
    />
  )
}
