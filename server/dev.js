import { handle } from './supabase.js'
import { loadEnv } from 'vite'
export function contributionServer() {
  function install(server) {
    const env = {
      ...loadEnv(server.config.mode, server.config.root, ''),
      ...process.env,
    }
    server.middlewares.use('/api/contributions', async (req, res) => {
      const request = new Request('http://localhost' + req.url, {
        method: req.method,
        headers: req.headers,
        ...(!['GET', 'HEAD'].includes(req.method)
          ? { body: req, duplex: 'half' }
          : {}),
      })
      const result = await handle(request, env)
      res.statusCode = result.status
      result.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(await result.text())
    })
  }
  return {
    name: 'gallery-endpoint',
    configureServer: install,
    configurePreviewServer: install,
  }
}
