import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
  ],
})
const page = await browser.newPage({ viewport: { width: 1380, height: 890 } })
page.on('pageerror', (e) => console.log(e.message))
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type()))
    console.log(m.text().slice(0, 250))
})
page.setDefaultTimeout(35000)
const click = (name) =>
  page.getByRole('button', { name, exact: true }).last().click()
const shot = async (name) => {
  await page
    .locator('#maker')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForTimeout(250)
  await page.screenshot({ path: '../' + name + '.png' })
}
await page.goto(process.env.URL || 'http://localhost:3000/')
await page.waitForSelector('#maker')
await page.locator('#maker').evaluate((el) => el.scrollIntoView())
await page.waitForTimeout(3300)
await page.locator('#year').fill('2024')
const home = page.getByLabel('শুরুর জায়গা', { exact: true })
await home.fill('Dhaka')
await home.press('Enter')
for (const name of ['শ্রীমঙ্গল', 'সাজেক ভ্যালি', 'কক্সবাজার']) await click(name)
await page.locator('select').first().selectOption('ট্রেন')
await page.locator('input[type=date]').first().fill('2024-03-15')
await shot('places')
await click('পরের ধাপ')
await click('১৫ সেকেন্ড')
if (process.env.CLIP)
  await page
    .locator('input[accept="video/*"]')
    .setInputFiles('public/videos/bangladesh.mp4')
if (process.env.SAT) await click('স্যাটেলাইট')
await page.waitForTimeout(1600)
await shot('style')
await click('পরের ধাপ')
await click('ফোক শোনো')
await page.waitForTimeout(900)
await shot('music')
await click('পরের ধাপ')
await click('ডাউনলোডের জন্য তৈরি করো')
await page.waitForTimeout(6800)
await shot('preview')
const file = page.waitForEvent('download')
await page.locator('a[download]').click()
const download = await file
await download.saveAs('../' + download.suggestedFilename())
console.log(download.suggestedFilename())
if (process.env.REEL) {
  await click('রিলসের জন্য MP4 বানাও')
  await page
    .getByText('রিলসের জন্য ৩০ fps MP4 প্রস্তুত।')
    .waitFor({ timeout: 200000 })
  const result = page.waitForEvent('download')
  await page.locator('a[download]').click()
  await (await result).saveAs('../Reel-2024.mp4')
}
await browser.close()
