import { contributions, reply } from './contributions.js'
function bucketStore(bucket) {
  return {
    async get(key) {
      const file = await bucket.get(key)
      return file ? file.json() : null
    },
    put: (key, entry) =>
      bucket.put(key, JSON.stringify(entry), {
        httpMetadata: { contentType: 'application/json' },
      }),
    delete: (key) => bucket.delete(key),
    async list(folder, before, limit) {
      const prefix = folder + '/'
      const result = await bucket.list({
        prefix,
        limit,
        ...(before ? { startAfter: prefix + before + '.json' } : {}),
      })
      return result.objects.map((obj) => obj.key)
    },
  }
}
// This preview is deployed to a single-account, owner-only Site. Pin that
// account once. Do not enable initial binding on a multi-user deployment.
async function isReviewer(bucket, user, email, env) {
  if (!user) return false
  if (env.REVIEWER_EMAIL)
    return !!email && email.toLowerCase() === env.REVIEWER_EMAIL.toLowerCase()
  const k = 'private/reviewer.json'
  let file = await bucket.get(k)
  if (!file && env.BIND_PRIVATE_REVIEWER === 'yes') {
    await bucket.put(k, JSON.stringify({ user }), {
      onlyIf: { etagDoesNotMatch: '*' },
    })
    file = await bucket.get(k)
  }
  return file && (await file.json()).user === user
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (url.pathname !== '/api/contributions') return env.ASSETS.fetch(req)
    try {
      const user = req.headers.get('oai-authenticated-user-id')
      const email = req.headers.get('oai-authenticated-user-email')
      const reviewer = await isReviewer(env.BUCKET, user, email, env)
      return await contributions(req, {
        store: bucketStore(env.BUCKET),
        user,
        reviewer,
        auth: { kind: 'site' },
      })
    } catch {
      return reply({ error: 'unavailable' }, 503)
    }
  },
}
