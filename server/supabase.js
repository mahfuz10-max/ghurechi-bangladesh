import { contributions, reply } from './contributions.js'
// Vercel / Netlify. A private Supabase Storage bucket, with no client policies.
export async function handle(request, env) {
  try {
    const url = env.SUPABASE_URL?.replace(/\/$/, '')
    const anon = env.SUPABASE_PUBLISHABLE_KEY
    const secret = env.SUPABASE_SECRET_KEY
    const admin = env.CONTRIBUTION_ADMIN_EMAIL?.trim().toLowerCase()
    if (!url || !anon || !secret || !admin)
      return reply({ enabled: false, items: [] }, 503)
    const authorization = request.headers.get('authorization')
    let account = null
    if (authorization?.startsWith('Bearer ')) {
      const response = await fetch(url + '/auth/v1/user', {
        headers: { apikey: anon, authorization },
      })
      if (response.ok) account = await response.json()
      if (
        !account?.email_confirmed_at ||
        !account?.app_metadata?.providers?.includes('google')
      )
        account = null
    }
    const bucket = 'ghurechi'
    async function storage(path, method = 'GET', body) {
      const resp = await fetch(url + '/storage/v1/object/' + path, {
        method,
        headers: {
          apikey: secret,
          ...(secret.startsWith('ey')
            ? { authorization: 'Bearer ' + secret }
            : {}),
          'content-type': 'application/json',
          'x-upsert': 'true',
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      if (!resp.ok) {
        if (
          method === 'GET' &&
          (resp.status === 404 ||
            [404, '404'].includes((await resp.json()).statusCode))
        )
          return null
        throw Error('storage')
      }
      return resp.json()
    }
    const store = {
      get: (k) => storage('authenticated/' + bucket + '/' + k),
      put: (k, data) => storage(bucket + '/' + k, 'POST', data),
      delete: (k) => storage(bucket, 'DELETE', { prefixes: [k] }),
      async list(folder, before, limit) {
        let offset = 0
        const found = []
        do {
          const results = await storage('list/' + bucket, 'POST', {
            prefix: folder + '/',
            sortBy: { column: 'name', order: 'asc' },
            limit: 100,
            offset,
          })
          for (const x of results)
            if (
              x.name.endsWith('.json') &&
              (!before || x.name > before + '.json')
            )
              found.push(folder + '/' + x.name)
          if (results.length < 100) break
          offset += 100
        } while (found.length < limit)
        return found.slice(0, limit)
      },
    }
    return await contributions(request, {
      store,
      user: account?.id,
      reviewer: account?.email?.toLowerCase() === admin,
      auth: { kind: 'supabase', url, anon },
    })
  } catch {
    return reply({ error: 'unavailable' }, 503)
  }
}
