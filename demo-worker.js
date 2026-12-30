/* 评审数据只在当前站点和浏览器内使用。 */
importScripts('./demo-api.js', './demo-extras.js')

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
    const upgraded = ensureDemoExamples(state)
    const method = event.request.method
    const contentType = event.request.headers.get('content-type') || ''
    let body = {}
    if (method !== 'GET' && method !== 'HEAD') {
      if (contentType.includes('application/json')) body = (await event.request.json()) ?? {}
      if (contentType.startsWith('multipart/form-data') && url.pathname === '/api/v1/files/upload') {
        const count = Number(event.request.headers.get('content-length'))
        if (count > 256000) return Response.json({ code: 41300, msg: '演示文件最多 128 KB。' }, { status: 413 })
        body = await event.request.formData()
      }
    }
    const result = await demoExtras(url, method, body, state) ?? demoApi(url, method, body, state)
    if (upgraded || result.persist) await cache.put(snapshot, Response.json(state))
    return result.response
  }).catch(error => {
    console.error('浏览器演示数据处理失败', error.name)
    return Response.json({ code: 50000, msg: '演示数据读取失败', detail: '演示数据读取失败' }, { status: 500 })
  })
  queue = next.then(() => undefined)
  event.respondWith(next)
})
