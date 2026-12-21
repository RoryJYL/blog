import { Link } from 'react-router'
import { cn } from '@/lib/tailwind-utils'

const headingClass = cn(
  'leading-[1.5] font-semibold tracking-[-0.012em] text-balance',
  '[&_span]:inline-block [&_span]:max-w-full',
)

export function ArticleHeading({
  item,
  href,
}: {
  item: {
    title: string
    displayDate: string
    category?: string
    readingTime?: { text: string }
  }
  href?: string
}) {
  const { title, displayDate, readingTime } = item
  // 问句优先在问号之后换行，避免“吗？”单独出现在下一行。
  const question = title.indexOf('？') + 1
  const heading =
    question && question < title.length ? (
      <>
        <span>{title.slice(0, question)}</span>
        <wbr />
        <span>{title.slice(question)}</span>
      </>
    ) : (
      title
    )

  return (
    <header>
      {href ? (
        <h2
          className={cn(
            headingClass,
            'text-[23px] mobile:text-[clamp(18px,5.6vw,20px)]',
          )}
        >
          <Link to={href} className="text-copy hover:text-emphasis">
            {heading}
          </Link>
        </h2>
      ) : (
        <h1
          className={cn(
            headingClass,
            'text-[28px] mobile:text-[clamp(21px,6vw,23px)]',
          )}
        >
          {heading}
        </h1>
      )}
      <div
        className={cn(
          'flex flex-wrap items-center gap-x-3 gap-y-1',
          'text-[14px] leading-[1.6] text-muted-foreground tabular-nums',
          'mobile:gap-x-2.25 mobile:text-[13px]',
          "[&_span]:before:mr-3 [&_span]:before:content-['·']",
          'mobile:[&_span]:before:mr-2.25',
          href
            ? 'mt-1.75 mb-3.25 mobile:mb-2.75'
            : 'mt-2.75 mb-6.5 mobile:mb-4.5',
        )}
      >
        <time dateTime={displayDate}>{displayDate}</time>
        {item.category && <span>{item.category}</span>}
        {!href && readingTime && <span>{readingTime.text}</span>}
      </div>
    </header>
  )
}
