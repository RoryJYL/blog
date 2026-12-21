import { useParams } from 'react-router'
import { AdjacentNav } from '@/app/components/adjacent-nav'
import { BadgeList } from '@/app/components/badge-list'
import GoTop from '@/app/components/go-top'
import MainLayout from '@/app/components/main-layout'
import { ArticleHeading } from '@/app/components/main-layout/article-heading'
import { ArticleWrapper } from '@/app/components/markdown-components/article-wrapper'
import { PostList } from '@/app/components/post-list'
import TableOfContents from '@/app/components/toc'
import { getAdjacentPosts, getPost } from '@/lib/content'
import { MDXContent } from '@/lib/mdx'
import { pageMeta } from '@/lib/meta'
import { getPostBadges } from '@/lib/post-utils'
import { cn } from '@/lib/tailwind-utils'
import NotFound from './not-found'

export const meta = ({ params }: { params: { slug: string } }) => {
  const post = getPost(params.slug)

  return pageMeta(
    post ? `${post.title} | Rory's Blog` : "页面不存在 | Rory's blog",
  )
}

export default function Post() {
  const { slug } = useParams()
  const post = slug ? getPost(slug) : undefined

  if (!post) {
    return <NotFound />
  }

  const { headerImage, title, toc } = post
  const { previous, next } = getAdjacentPosts(post.slug)
  const badges = getPostBadges(post)

  return (
    <>
      <MainLayout
        right={
          <>
            {toc.length > 0 && <TableOfContents toc={toc} />}
            <PostList currentSlug={post.slug} />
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
          </>
        }
      />
      <GoTop toc={toc} />
    </>
  )
}
