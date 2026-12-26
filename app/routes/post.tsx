import { AdjacentNav } from '@/app/components/adjacent-nav'
import { BadgeList } from '@/app/components/badge-list'
import { Comments } from '@/app/components/comments'
import GoTop from '@/app/components/go-top'
import MainLayout from '@/app/components/main-layout'
import { ArticleHeading } from '@/app/components/main-layout/article-heading'
import { ArticleWrapper } from '@/app/components/markdown-components/article-wrapper'
import { PostList } from '@/app/components/post-list'
import TableOfContents from '@/app/components/toc'
import { getPost } from '@/lib/content.server'
import { MDXContent } from '@/lib/mdx'
import { pageMeta } from '@/lib/meta'
import { getPostBadges } from '@/lib/post-utils'
import { cn } from '@/lib/tailwind-utils'
import type { Route } from './+types/post'

export function loader({ params }: Route.LoaderArgs) {
  return getPost(params.slug)
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  pageMeta(
    loaderData
      ? `${loaderData.post.title} | Rory's Blog`
      : "页面不存在 | Rory's blog",
  )

export default function Post({ loaderData }: Route.ComponentProps) {
  const { post, links, previous, next } = loaderData
  const { headerImage, title, toc } = post
  const badges = getPostBadges(post)

  return (
    <>
      <MainLayout
        right={
          <>
            {toc.length > 0 && <TableOfContents toc={toc} />}
            <PostList basePath="/posts" links={links} currentSlug={post.slug} />
          </>
        }
        main={
          <>
            <article id="content">
              <ArticleHeading item={post} />
              {headerImage && (
                <img
                  key={headerImage}
                  className={cn(
                    'mt-6.25 mb-7.25 h-auto w-full',
                    'rounded-[8px] bg-muted',
                    'mobile:my-4.5',
                  )}
                  src={headerImage}
                  {...post.headerImageSize}
                  alt={title}
                />
              )}
              <ArticleWrapper>
                <MDXContent code={post.code} />
              </ArticleWrapper>
              <BadgeList badges={badges} />
            </article>
            <AdjacentNav previous={previous} next={next} />
            {import.meta.env.VITE_COMMENTS_ENABLED === 'true' && (
              <Comments
                key={post.commentPath}
                path={post.commentPath}
                title="评论"
              />
            )}
          </>
        }
      />
      <GoTop toc={toc} />
    </>
  )
}
