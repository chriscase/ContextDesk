// Export the approved artwork once so revealing Home costs no runtime Canvas work.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'

const art = new URL('../art/', import.meta.url)
const dest = new URL('../../desktop/src/assets/studio/', import.meta.url)
await mkdir(dest, { recursive: true })
for (const name of [
  'marks/contextdesk.svg',
  'illustrations/card-wave.svg',
  'illustrations/card-layers.svg',
  'illustrations/card-orbit.svg',
]) {
  await copyFile(new URL(name, art), new URL(name.split('/').pop(), dest))
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ path: fileURLToPath(new URL('canvas/contextdesk.js', art)) })
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    window.drawContextDeskLandscape(canvas)
    const output = document.createElement('canvas')
    output.width = 1440
    output.height = 380
    output.getContext('2d').drawImage(canvas, 0, 0, output.width, output.height)
    return output.toDataURL('image/webp', 0.9)
  })
  if (!url.startsWith('data:image/webp;base64,')) throw Error('WebP export failed')
  await writeFile(new URL('landscape.webp', dest), Buffer.from(url.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
