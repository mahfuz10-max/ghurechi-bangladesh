import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 375, height: 812 },
  isMobile: true,
  hasTouch: true,
})
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
p.on('dialog', (dialog) => dialog.accept())
p.setDefaultTimeout(12000)
const panel = p.locator('.panel')
const click = (name, container = p) =>
  container.getByRole('button', { name, exact: true }).click()
const check = async (label) => {
  await p.waitForTimeout(200)
  const width = await p.evaluate(() => document.documentElement.scrollWidth)
  console.log(label, width)
  assert.ok(width <= 375)
  assert.deepEqual(errors, [])
}
const tab = async (name) => {
  await click(name, p.locator('.tool-nav'))
  await check(name)
}
try {
  await p.goto(process.env.URL || 'http://localhost:3000')
  await p.locator('.tool-nav').waitFor()
  assert.equal(
    await p
      .getByRole('link', { name: 'Mustafizur Rahman Mahfuz' })
      .getAttribute('href'),
    'https://itsmahfuz.site',
  )
  await click('দৃশ্য থামাও')
  await click('একসাথে লিখি')
  await p.locator('#quick-input').fill('ঢাকা থেকে সিলেট, জাফলং, ঢাকা')
  await click('৪টি যোগ করো')
  assert.equal(await p.locator('.trip').count(), 4)
  await check('দ্রুত রুট')
  await click('ভ্রমণ টুলস')
  await p.waitForTimeout(1200)
  await check('ভ্রমণ গাইড')
  assert.equal(await panel.locator('article').count(), 64)
  await click('দর্শনীয় স্থান', panel)
  assert.equal(await panel.locator('article').count(), 70)
  await panel.getByLabel('জায়গার ধরন').selectOption('2')
  assert.ok((await panel.locator('article').count()) > 0)
  await click('খাবার ও পণ্য', panel)
  assert.equal(await panel.locator('article').count(), 64)
  await click('জেলা পরিচিতি', panel)
  await click('ঢাকা সেভ', panel)
  await click('সেভ করা', panel)
  assert.equal(await panel.locator('article').count(), 1)
  await tab('ট্রিপ প্ল্যানার')
  await p
    .getByLabel('এক লাইনে প্ল্যান')
    .fill('ঢাকা থেকে সিলেট, জাফলং, ৩ দিন, ২ জন, ৯,০০০ টাকা')
  await click('প্ল্যান বানাও', panel)
  assert.equal(await panel.locator('article').count(), 3)
  assert.equal(await panel.locator('.stage').count(), 2)
  assert.equal(
    await panel.locator('input[type=number]').last().inputValue(),
    '9000',
  )
  await click('ভিডিওতে এই রুট নাও')
  await p.waitForTimeout(800)
  assert.equal(await p.locator('.trip').count(), 3)
  await tab('বাংলাদেশ')
  await click('বর্তমান রুট থেকে যোগ করো')
  assert.equal(await panel.locator('.catalogue [aria-pressed=true]').count(), 2)
  await tab('বিশ্ব')
  await panel.getByLabel('তালিকা খোঁজো').fill('Bangladesh')
  await panel.locator('.catalogue button').first().click()
  await tab('ছবির ম্যাপ')
  await click('ঢাকা', panel)
  await panel.locator('input[type=file]').setInputFiles('public/scenes/0.jpg')
  await panel.locator('.catalogue').getByText('✓ ঢাকা').waitFor()
  const dl = p.waitForEvent('download')
  await click('PNG ডাউনলোড', panel)
  assert.ok((await dl).suggestedFilename().endsWith('.png'))
  await tab('পাসপোর্ট')
  await click('সিল ১', panel)
  await click('বিশ্ব', panel)
  await tab('রুট')
  await tab('ট্রেন')
  assert.ok((await panel.locator('article').count()) > 0)
  await click('স্টেশন অদলবদল')
  await tab('খেলি')
  for (const name of ['দেশ চিনি', 'ছবি দেখে চিনি', 'জেলা পাজল', 'কোনটা দূরে']) {
    await click(name, panel)
    if (name === 'জেলা পাজল') await panel.locator('canvas').waitFor()
    else {
      await panel.locator('.answers button').first().click()
      await click('পরের প্রশ্ন')
    }
  }
  await tab('সংগ্রহ')
  await click('এখনকার রুট সেভ করো')
  await p.reload()
  await tab('সংগ্রহ')
  await click('খোলো')
  assert.equal(await p.locator('.trip').count(), 3)
  await check('restore')
  await p.setViewportSize({ width: 1360, height: 875 })
  await tabDesktop()
  async function tabDesktop() {
    await click('বাংলাদেশ', p.locator('.tool-nav'))
    await p.locator('#tools').screenshot({ path: '../atlas.png' })
    await p.locator('footer').screenshot({ path: '../footer.png' })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
