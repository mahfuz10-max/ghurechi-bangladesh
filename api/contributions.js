import { handle } from '../server/supabase.js'
export default async function handler(req, res) {
  const request = new Request('https://local.invalid' + req.url, {
    method: req.method,
    headers: req.headers,
    body: ['GET', 'HEAD'].includes(req.method)
      ? undefined
      : typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body),
  })
  const result = await handle(request, process.env)
  res.statusCode = result.status
  result.headers.forEach((v, k) => res.setHeader(k, v))
  res.end(await result.text())
}
