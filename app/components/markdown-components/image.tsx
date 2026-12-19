import Zoom from 'react-medium-image-zoom'
import 'react-medium-image-zoom/dist/styles.css'
import { cn } from '@/lib/tailwind-utils'

export function ImageZoom({ src, alt }: { src?: string; alt?: string }) {
  return (
    <Zoom
      classDialog={cn(
        '[&_[data-rmiz-modal-overlay=visible]]:bg-background/80!',
        '[&_[data-rmiz-btn-unzoom]]:hidden!',
      )}
    >
      <img src={src} alt={alt} loading="lazy" />
    </Zoom>
  )
}
