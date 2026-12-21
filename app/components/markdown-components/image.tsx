import type { ComponentProps } from 'react'
import Zoom from 'react-medium-image-zoom'
import 'react-medium-image-zoom/dist/styles.css'
import { cn } from '@/lib/tailwind-utils'

export function ImageZoom({ alt, className, ...props }: ComponentProps<'img'>) {
  return (
    <Zoom
      classDialog={cn(
        '[&_[data-rmiz-modal-overlay=visible]]:bg-background/80!',
        '[&_[data-rmiz-btn-unzoom]]:hidden!',
      )}
    >
      <img
        {...props}
        className={cn('min-h-0', className)}
        alt={alt}
        loading="lazy"
      />
    </Zoom>
  )
}
