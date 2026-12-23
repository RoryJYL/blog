import { cn } from '@/lib/tailwind-utils'

export function ArticleWrapper({ children }: React.PropsWithChildren) {
  return (
    <div
      className={cn(
        'prose prose-slate max-w-none',
        'text-[17px] leading-[1.86] tracking-[0.008em] text-copy',
        'mobile:text-[16px] mobile:leading-[1.82]',
        'dark:prose-invert',
        '[--tw-prose-body:var(--copy)]!',
        '[--tw-prose-headings:var(--foreground)]!',
        '[--tw-prose-bold:var(--foreground)]!',
        '[--tw-prose-code:var(--copy)]!',
        '[--tw-prose-quotes:var(--muted-foreground)]!',
        '[--tw-prose-quote-borders:var(--border)]!',
        '[--tw-prose-hr:var(--border)]!',
        'prose-headings:scroll-mt-[calc(var(--header-height)+var(--content-top))]',
        '[&_:is(h2,h3,h4)]:mt-[1.9em] [&_:is(h2,h3,h4)]:mb-[0.8em]',
        '[&_:is(h2,h3,h4)]:leading-[1.5]',
        'prose-h2:text-[1.32em] prose-h3:text-[1.14em]',
        'prose-p:my-[1.2em] prose-p:text-pretty',
        'prose-p:first:mt-0 prose-p:last:mb-0',
        'prose-img:mx-auto prose-img:rounded-[8px]',
        'prose-a:underline-offset-4 prose-a:transition-opacity',
        'hover:prose-a:opacity-75 dark:hover:prose-a:opacity-85',
      )}
    >
      {children}
    </div>
  )
}
