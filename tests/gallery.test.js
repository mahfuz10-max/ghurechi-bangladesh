import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contributions, validPhoto } from '../server/contributions.js'
import worker from '../server/worker.js'
import { handle } from '../server/supabase.js'
const original = readFileSync(
  new URL('../public/scenes/5.jpg', import.meta.url),
)
const safeJPEG = Buffer.concat([
  original.subarray(0, 2),
  original.subarray(4 + original.readUInt16BE(4)),
])
const photo = 'data:image/jpeg;base64,' + safeJPEG.toString('base64')
const submission = {
  action: 'submit',
  consent: true,
  place: 'সেন্ট মার্টিন',
  district: 11,
  author: 'টেস্ট',
  story: 'সমুদ্র',
  photo,
}
function memory() {
  const rows = new Map()
  return {
    rows,
    get: (k) => rows.get(k),
    put: (k, v) => rows.set(k, v),
    delete: (k) => rows.delete(k),
    list: (folder, cursor, max) =>
      [...rows.keys()]
        .filter(
          (k) =>
            k.startsWith(folder + '/') &&
            (!cursor || k > folder + '/' + cursor + '.json'),
        )
        .sort()
        .slice(0, max),
  }
}
const request = (body, query = '') =>
  new Request(
    'https://test.invalid/api/contributions' + query,
    body
      ? {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-ghurechi': 'photo',
          },
          body: JSON.stringify(body),
        }
      : {},
  )
test('login, consent, image metadata, validation and reviewer permissions are enforced by API', async () => {
  const store = memory()
  const send = (body, options = {}) =>
    contributions(request(body), { store, user: 'user1', ...options })
  assert.ok(validPhoto(photo))
  assert.equal(
    validPhoto('data:image/jpeg;base64,' + original.toString('base64')),
    false,
  )
  assert.equal((await send(submission, { user: null })).status, 401)
  for (const fields of [
    { consent: false },
    { district: 64 },
    { story: 'x'.repeat(301) },
    { photo: 'data:image/svg+xml,test' },
    { author: ' ' },
  ])
    assert.equal((await send({ ...submission, ...fields })).status, 422)
  assert.equal((await send({ ...submission, reviewer: true })).status, 201)
  assert.equal((await (await send()).json()).items.length, 0)
  assert.equal(
    (
      await contributions(request(null, '?view=pending'), {
        store,
        user: 'user1',
      })
    ).status,
    403,
  )
  const req = await contributions(request(null, '?view=pending'), {
    store,
    user: 'mod',
    reviewer: true,
  })
  const row = (await req.json()).items[0]
  assert.equal(row.photo, photo)
  assert.ok(!row.userKey)
  assert.equal((await send({ action: 'approve', id: row.id })).status, 403)
  assert.equal(
    (await send({ action: 'approve', id: row.id }, { reviewer: true })).status,
    200,
  )
  assert.equal(
    (await (await send(null, { user: null })).json()).items[0].story,
    'সমুদ্র',
  )
  assert.equal(
    (await send({ action: 'remove', id: row.id }, { reviewer: true })).status,
    200,
  )
  assert.equal((await (await send()).json()).items.length, 0)
})
test('rate limit, pagination and rejection', async () => {
  const store = memory(),
    account = { store, user: 'u', reviewer: true }
  for (let n = 0; n < 8; n++)
    assert.equal(
      (await contributions(request(submission), account)).status,
      201,
    )
  assert.equal((await contributions(request(submission), account)).status, 429)
  const first = await (
    await contributions(request(null, '?view=pending'), account)
  ).json()
  const second = await (
    await contributions(
      request(null, '?view=pending&before=' + first.next),
      account,
    )
  ).json()
  assert.equal(first.items.length, 6)
  assert.equal(second.items.length, 2)
  assert.equal(
    (
      await contributions(
        request({ id: first.items[0].id, action: 'reject' }),
        account,
      )
    ).status,
    200,
  )
})
test('private Site binds reviewer only once and other users cannot approve', async () => {
  const db = memory()
  const env = {
    BIND_PRIVATE_REVIEWER: 'yes',
    BUCKET: {
      get: (k) => (db.get(k) ? { json: () => JSON.parse(db.get(k)) } : null),
      put: db.put,
      list: async () => ({ objects: [] }),
    },
  }
  async function read(user) {
    const req = request()
    if (user) req.headers.set('oai-authenticated-user-id', user)
    return (await worker.fetch(req, env)).json()
  }
  assert.equal((await read(null)).reviewer, false)
  assert.equal((await read('owner')).reviewer, true)
  assert.equal((await read('visitor')).reviewer, false)
  assert.equal((await handle(request(), {})).status, 503)
})
test('Supabase adapter only trusts the validated Google user and keeps the secret server side', async (t) => {
  const env = {
    SUPABASE_URL: 'https://example.invalid',
    SUPABASE_PUBLISHABLE_KEY: 'public',
    SUPABASE_SECRET_KEY: 'secret123',
    CONTRIBUTION_ADMIN_EMAIL: 'owner@example.invalid',
  }
  const { mock } = t
  mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/auth/v1/user'))
      return Response.json({
        id: 'xyz',
        email: env.CONTRIBUTION_ADMIN_EMAIL,
        email_confirmed_at: '2025',
        app_metadata: { providers: [options.headers.authorization.slice(7)] },
      })
    if (url.endsWith('/list/ghurechi')) return Response.json([])
    throw Error('Unexpected request')
  })
  for (const kind of ['google', 'email']) {
    const req = request()
    req.headers.set('authorization', 'Bearer ' + kind)
    const result = await (await handle(req, env)).json()
    assert.equal(result.reviewer, kind === 'google')
    assert.equal(result.signedIn, kind === 'google')
    assert.ok(!JSON.stringify(result).includes('secret123'))
  }
})
