// Only the gallery is public. Identity and reviewer permissions come from the
// hosting adapter, never the submitted form. Storage is private in both hosts.
const limit = 6
const idFormat = /^\d{13}-[a-f0-9-]{36}$/
const key = (folder, id) => folder + '/' + id + '.json'
const headers = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
}
export const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers })
function validText(s, n) {
  return (
    typeof s === 'string' &&
    s.trim().length <= n &&
    !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)
  )
}
// The browser re-encodes to baseline JPEG. Never accept EXIF/GPS, comments,
// embedded files or an oversized decoded surface from a custom client.
export function validPhoto(input) {
  if (
    typeof input !== 'string' ||
    input.length > 780000 ||
    !input.startsWith('data:image/jpeg;base64,')
  )
    return false
  try {
    const bytes = atob(input.slice(23))
    const u = (i) => bytes.charCodeAt(i)
    const word = (i) => u(i) * 256 + u(i + 1)
    if (word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) return false
    let frame = false
    for (let i = 2; i < bytes.length - 3;) {
      if (u(i) !== 255) return false
      const marker = u(i + 1),
        size = word(i + 2)
      if (size < 2 || i + size + 2 > bytes.length) return false
      if (marker === 224 && bytes.slice(i + 4, i + 9) !== 'JFIF\0') return false
      const colorProfile =
        marker === 226 && bytes.slice(i + 4, i + 16) === 'ICC_PROFILE\0'
      if (!colorProfile && ((marker >= 225 && marker <= 239) || marker === 254))
        return false
      if (marker === 192 || marker === 194) {
        const h = word(i + 5),
          w = word(i + 7)
        if (!w || !h || w > 1920 || h > 1920) return false
        frame = true
      }
      if (marker === 218) return frame && i + size + 4 < bytes.length
      i += 2 + size
    }
  } catch {}
  return false
}
function publicEntry({ id, district, place, author, story, photo, created }) {
  return { id, district, place, author, story, photo, created }
}
export async function contributions(
  request,
  { store, user, auth, reviewer = false },
) {
  const { searchParams: q } = new URL(request.url)
  const queue = q.get('view') === 'pending'
  const fail = (error, code) => reply({ error }, code)
  if (!store) return reply({ enabled: false, items: [] }, 503)
  if (queue && !(user && reviewer)) return fail('denied', 403)
  if (request.method === 'GET') {
    const cursor = q.get('before') || ''
    if (cursor && !idFormat.test(cursor)) return fail('invalid', 400)
    const folder = queue ? 'pending' : 'gallery'
    const keys = await store.list(folder, cursor, limit + 1)
    const items = await Promise.all(
      keys.slice(0, limit).map((k) => store.get(k)),
    )
    return reply({
      enabled: true,
      signedIn: !!user,
      reviewer: !!(user && reviewer),
      auth,
      items: items.filter(Boolean).map(publicEntry),
      next:
        keys.length > limit
          ? keys[limit - 1].split('/').pop().slice(0, -5)
          : null,
    })
  }
  if (!user) return fail('login', 401)
  if (request.method !== 'POST') return fail('method', 405)
  if (
    !request.headers.get('content-type')?.startsWith('application/json') ||
    request.headers.get('x-ghurechi') !== 'photo' ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail('invalid', 403)
  if (Number(request.headers.get('content-length')) > 810000)
    return fail('large', 413)
  let body
  try {
    const raw = await request.text()
    if (raw.length > 804000) return fail('large', 413)
    body = JSON.parse(raw)
  } catch {
    return fail('invalid', 400)
  }
  if (!body || typeof body !== 'object') return fail('invalid', 400)
  const { action, id } = body
  if (action === 'submit') {
    const { place, district, author, story, photo, consent } = body
    if (
      consent !== true ||
      !Number.isInteger(district) ||
      district < 0 ||
      district > 63 ||
      !validText(place, 80) ||
      !place.trim() ||
      !validText(author, 50) ||
      !author.trim() ||
      !validText(story, 300) ||
      !validPhoto(photo)
    )
      return fail('invalid', 422)
    const now = Date.now()
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(user),
    )
    const userKey = Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('')
    const quota = 'limits/' + userKey + '.json'
    const latest = await store.get(quota)
    const times = (latest?.times || []).filter((t) => now - t < 3600000)
    if (times.length >= 8) return fail('limit', 429)
    const entry = {
      id:
        String(9999999999999 - now).padStart(13, '0') +
        '-' +
        crypto.randomUUID(),
      district,
      place: place.trim(),
      author: author.trim(),
      story: story.trim(),
      photo,
      created: new Date(now).toISOString(),
      userKey,
      consent: true,
    }
    await store.put(quota, { times: [...times, now] })
    await store.put(key('pending', entry.id), entry)
    return reply({ status: 'pending' }, 201)
  }
  if (!reviewer) return fail('denied', 403)
  if (!idFormat.test(id) || !['approve', 'reject', 'remove'].includes(action))
    return fail('invalid', 400)
  const src = key(action === 'remove' ? 'gallery' : 'pending', id)
  const entry = await store.get(src)
  if (!entry) return fail('gone', 404)
  if (action === 'approve') await store.put(key('gallery', id), entry)
  await store.delete(src)
  return reply({ status: action })
}
