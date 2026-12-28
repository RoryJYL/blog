import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { type Connect, defineConfig, type ProxyOptions } from 'vite'
import svgr from 'vite-plugin-svgr'

const root = fileURLToPath(new URL('.', import.meta.url))

const API_URLS = {
  local: {
    PSN: 'http://localhost:8787',
    STEAM: 'http://localhost:8788',
  },
  remote: {
    PSN: 'https://playstation-network-api.fw45rqnzhz.workers.dev',
    STEAM: 'https://steam-api.fw45rqnzhz.workers.dev',
  },
}

function gameProxy(
  target: string,
  rewrite?: ProxyOptions['rewrite'],
): ProxyOptions {
  return {
    target,
    changeOrigin: true,
    rewrite,
    bypass(req) {
      if (req.method !== 'GET') return false
      // 公开接口不需要浏览器发给 localhost 的凭据。
      delete req.headers.cookie
      delete req.headers.authorization
    },
  }
}

// Velite 在独立进程里监听内容变化，每次请求都读取最新清单。
const commentPaths: Connect.NextHandleFunction = async (_req, res, next) => {
  try {
    const paths = await readFile('.velite/comment-paths.json')
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end(paths)
  } catch (error) {
    next(error)
  }
}

export default defineConfig(({ mode, command }) => {
  const isDev = mode === 'development' || mode === 'mailtest'
  const apiSource = isDev ? (process.env.GAMER_API_SOURCE ?? 'local') : 'remote'

  if (!(apiSource in API_URLS)) {
    throw new Error(
      `GAMER_API_SOURCE 只能是 local 或 remote，当前值：${apiSource}`,
    )
  }

  const apiUrls = API_URLS[apiSource as keyof typeof API_URLS]
  // 服务端读取档案始终用绝对地址。
  const proxyPresence = command === 'serve' && isDev && apiSource === 'remote'
  const presenceBases = proxyPresence
    ? { PSN: '/__psn', STEAM: '/__steam' }
    : apiUrls

  return {
    plugins: [
      tailwindcss(),
      {
        name: 'comment-paths',
        configureServer(server) {
          server.middlewares.use('/comment-paths.json', commentPaths)
        },
      },
      reactRouter(),
      svgr(),
    ],
    // 开发时预扫路由依赖，避免首次切页触发二次预构建和 504。
    optimizeDeps: {
      entries: ['app/entry.client.tsx', 'app/root.tsx', 'app/routes/*.tsx'],
    },
    server: {
      proxy: {
        '^/api/comments(?:/|[?]|$)': {
          target: 'http://127.0.0.1:8789',
          changeOrigin: false,
        },
        '^/api/trophy-details/[A-Za-z0-9_-]+$': gameProxy(apiUrls.PSN),
        '^/api/achievement-details/[0-9]+$': gameProxy(apiUrls.STEAM),
        ...(proxyPresence && {
          [`^${presenceBases.PSN}/api/presence$`]: gameProxy(
            apiUrls.PSN,
            () => '/api/presence',
          ),
          [`^${presenceBases.STEAM}/api/presence$`]: gameProxy(
            apiUrls.STEAM,
            () => '/api/presence',
          ),
        }),
      },
    },
    resolve: {
      alias: {
        '@': root,
        '@app': `${root}app`,
      },
    },
    define: {
      // 构建期常量，不是运行时配置
      'process.env.PSN_API_URL': JSON.stringify(apiUrls.PSN),
      'process.env.STEAM_API_URL': JSON.stringify(apiUrls.STEAM),
      'process.env.PSN_PRESENCE_BASE_URL': JSON.stringify(presenceBases.PSN),
      'process.env.STEAM_PRESENCE_BASE_URL': JSON.stringify(
        presenceBases.STEAM,
      ),
    },
  }
})
