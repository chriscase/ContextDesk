import { mkdir, writeFile } from 'node:fs/promises'
import { openBook } from './browser.mjs'

// Render the actual demo at a fixed viewport. Never include a browser profile or live data.
const { browser, page, keys, navigate, errors } = await openBook()
try {
  await mkdir('src/previews', { recursive: true })
  for (const id of keys) {
    await navigate(id)
    const png = await page.screenshot({ animations: 'disabled' })
    const webp = await page.evaluate(async (data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 400
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, 640, 400)
      return canvas.toDataURL('image/webp', 0.84).split(',')[1]
    }, png.toString('base64'))
    await writeFile('src/previews/' + id + '.webp', Buffer.from(webp, 'base64'))
    console.log('Captured', id)
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
