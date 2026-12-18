import { cn } from '@/lib/tailwind-utils'

type MainLayoutProps = {
  left?: React.ReactNode
  main: React.ReactNode
  right?: React.ReactNode
}

export default function MainLayout({ left, main, right }: MainLayoutProps) {
  return (
    <div
      className={cn(
        'mx-auto px-4 pt-4 pb-6 xl:max-w-7xl md:max-w-5xl md:min-h-[calc(100vh-56px-168px)]',
        'md:grid md:gap-x-4 md:grid-cols-narrow-wide',
        'xl:grid-cols-balanced-wide',
      )}
    >
      <div className="order-0 min-w-0">{main}</div>
      <aside className="-order-1 min-w-0">{left}</aside>
      <aside className="order-1 hidden min-w-0 xl:block">{right}</aside>
    </div>
  )
}
