/* 浏览器评审模式。API 请求在站点作用域内处理，不转发到服务端。 */
importScripts('./demo-api.js')

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

const cacheKey = 'review-state:' + self.registration.scope
const snapshot = new URL('demo-state-v1.json', self.registration.scope).href
let queue = Promise.resolve()

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/api/')) return
  const next = queue.then(async () => {
    const cache = await caches.open(cacheKey)
    const saved = await cache.match(snapshot)
    const state = saved ? await saved.json() : createDemoState()
    const method = event.request.method
    const json = method !== 'GET' && method !== 'HEAD' &&
      event.request.headers.get('content-type')?.includes('application/json')
    const body = json ? await event.request.json() : {}
    const result = demoApi(url, method, body ?? {}, state)
    if (result.persist) await cache.put(snapshot, Response.json(state))
    return result.response
  }).catch(() => Response.json({ code: 500, msg: '演示数据读取失败', detail: '演示数据读取失败' }, { status: 500 }))
  queue = next.then(() => undefined)
  event.respondWith(next)
})
