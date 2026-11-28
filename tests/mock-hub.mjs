// 测试用:模拟中枢 flowdash-admin 的公开反馈采集接口,验证 /api/suggestion 的
// 转发、成功应答与限流逻辑。只在本地测试时跑,不进任何部署。
import http from 'node:http'

let hits = 0
const server = http.createServer((req, res) => {
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    hits++
    console.log(`[mock-hub] #${hits} ${req.method} ${req.url} headers=${JSON.stringify(req.headers)} body=${body}`)
    if (req.url === '/api/public/feedback' && req.method === 'POST') {
      res.writeHead(201, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ ok: true, id: `mock-${hits}` }))
      return
    }
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ message: 'not found' }))
  })
})
server.listen(23999, '127.0.0.1', () => console.log('[mock-hub] listening on 23999'))
