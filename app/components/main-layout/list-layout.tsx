import type { ReactNode } from 'react'
import { Pagination } from '../pagination'
import { type ContentLink, PostList } from '../post-list'
import MainLayout from './index'
import { WritingFeed } from './writing-feed'

type ListLayoutProps = {
  basePath: '/posts' | '/thoughts'
  items: ContentLink[]
  links: ContentLink[]
  page: number
  totalPages: number
  children: ReactNode
}

export function ListLayout({
  basePath,
  items,
  links,
  page,
  totalPages,
  children,
}: ListLayoutProps) {
  return (
    <MainLayout
      right={<PostList basePath={basePath} links={links} pageItems={items} />}
      main={
        <>
          <WritingFeed title={basePath === '/posts' ? '文章' : '絮语'}>
            {children}
          </WritingFeed>
          <Pagination
            basePath={basePath}
            totalPages={totalPages}
            currentPage={page}
          />
        </>
      }
    />
  )
}
