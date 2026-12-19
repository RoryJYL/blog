import { Outlet } from 'react-router'
import MainLayout from '@/app/components/main-layout'
import { PostList } from '@/app/components/post-list'

/** 文章 / 絮语列表页共用的双栏布局，右侧为当前列表的目录 */
export default function ListLayout() {
  return <MainLayout right={<PostList />} main={<Outlet />} />
}
