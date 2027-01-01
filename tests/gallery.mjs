import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { contributions } from '../server/contributions.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({ viewport: { width: 1360, height: 860 } })
const errors = [],
  rows = new Map()
p.on('pageerror', (e) => errors.push(e.message))
p.on('dialog', (d) => d.accept())
p.setDefaultTimeout(12000)
const store = {
  get: (k) => rows.get(k),
  put: (k, v) => rows.set(k, v),
  delete: (k) => rows.delete(k),
  list: (folder, cursor, max) =>
    [...rows.keys()]
      .filter((k) => k.startsWith(folder + '/'))
      .sort()
      .slice(0, max),
}
let user = null
// Test fixtures are confined to the browser test. No hosted submissions.
await p.route('**/api/contributions**', async (route) => {
  const req = route.request()
  const request = new Request(req.url(), {
    method: req.method(),
    headers: req.headers(),
    body: req.postData() || undefined,
  })
  const response = await contributions(request, {
    store,
    user,
    reviewer: user === 'owner',
    auth: user
      ? { kind: 'site' }
      : { kind: 'supabase', url: 'https://example.invalid', anon: 'public' },
  })
  await route.fulfill({
    status: response.status,
    contentType: 'application/json',
    body: await response.text(),
  })
})
const gallery = p.locator('#contribute')
const click = (name) =>
  gallery.getByRole('button', { name, exact: true }).click()
const dialog = p.locator('.gallery-dialog')
try {
  await p.goto((process.env.URL || 'http://localhost:4173') + '/#contribute')
  await gallery.scrollIntoViewIfNeeded()
  await click('ছবি দাও')
  await dialog.getByText('Google দিয়ে লগইন করো').waitFor()
  await click('বন্ধ করো')
  user = 'guest'
  await click('গ্যালারি হালনাগাদ করো')
  await click('ছবি দাও')
  await p
    .getByLabel('ছবি বেছে নাও', { exact: true })
    .setInputFiles('public/scenes/5.jpg')
  await dialog.locator('img').waitFor()
  await dialog.locator('select').selectOption('11')
  await dialog.getByPlaceholder('যেমন জাফলং').fill('সেন্ট মার্টিন')
  await dialog.getByPlaceholder('তোমার নাম বা ছদ্মনাম').fill('নমুনা ফটোগ্রাফার')
  await dialog
    .locator('textarea')
    .fill('দ্বীপের শান্ত সকালে নীল ঢেউ আর মাছধরা নৌকা।')
  const send = dialog.getByRole('button', { name: 'পর্যালোচনার জন্য পাঠাও' })
  assert.ok(await send.isDisabled())
  await dialog.locator('input[type=checkbox]').check()
  await dialog.screenshot({ path: '../Contribution-Form.png' })
  await send.click()
  await dialog.getByText('ছবি জমা হয়েছে').waitFor()
  await click('ঠিক আছে')
  assert.equal(await p.locator('.gallery-item').count(), 0)
  assert.equal(await p.getByText('ছবি পর্যালোচনা', { exact: true }).count(), 0)
  user = 'owner'
  await click('গ্যালারি হালনাগাদ করো')
  await click('ছবি পর্যালোচনা')
  await click('প্রকাশ করো')
  await click('গ্যালারি দেখো')
  await p.locator('.gallery-item').waitFor()
  await click('সেন্ট মার্টিন বড় করে দেখো')
  await dialog.locator('img').waitFor()
  await click('বন্ধ করো')
  await click('সরাও')
  await p.locator('.gallery-item').waitFor({ state: 'detached' })
  await p.reload()
  await gallery.scrollIntoViewIfNeeded()
  await gallery.locator('.gallery-sub').waitFor()
  await gallery.screenshot({ path: '../Contribution-Section.png' })
  await p.setViewportSize({ width: 375, height: 812 })
  await gallery.screenshot({ path: '../Contribution-Mobile.png' })
  await click('ছবি দাও')
  assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth))
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  )
  assert.deepEqual(errors, [])
  console.log(
    'login UI, validation, JPEG re-encoding, review, publish, enlarge, removal and mobile passed',
  )
} finally {
  await browser.close()
}
