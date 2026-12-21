import {
  POST_PAGE_SIZE,
  postLinks,
  THOUGHT_PAGE_SIZE,
  thoughtLinks,
} from './content.server'

/** 列表页路径：索引页是规范路径，分页从第 2 页开始带数字（第 1 页不重复出现） */
function listRoutes(basePath: string, totalItems: number, pageSize: number) {
  const totalPages = Math.ceil(totalItems / pageSize)
  const routes = [basePath]

  for (let page = 2; page <= totalPages; page++) {
    routes.push(`${basePath}/${page}`)
  }

  return routes
}

/** 构建期预渲染路径清单。 */
export function getStaticRoutes(): string[] {
  return [
    '/',
    ...listRoutes('/posts', postLinks.length, POST_PAGE_SIZE),
    ...listRoutes('/thoughts', thoughtLinks.length, THOUGHT_PAGE_SIZE),
    ...postLinks.map((post) => post.url),
    ...thoughtLinks.map((thought) => thought.url),
    '/gamer-profile/playstation',
    '/gamer-profile/steam',
    '/404',
  ]
}
