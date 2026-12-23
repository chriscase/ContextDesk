// Render only the bundled fixtures. Keep the pixel dimensions of the original viewport.
import { mkdir, writeFile } from 'node:fs/promises'
import { openBook } from '../tests/browser.mjs'
import assert from 'node:assert/strict'

const { browser, page, keys, navigate, errors } = await openBook()
try {
  const screens = await page.locator('[data-story]').evaluateAll((cards) =>
    cards.map((card) => ({
      route: card.dataset.story,
      title: card.querySelector('h3').textContent.trim(),
      chapter: card.querySelector('.eyebrow span').textContent.split(' · ')[0],
      exercise: card.querySelector('p').textContent.trim(),
    })),
  )
  assert.deepEqual(
    screens.map((screen) => screen.route),
    keys,
  )
  const rows = []
  for (const theme of ['dark', 'light']) {
    await mkdir('references/' + theme, { recursive: true })
    if (theme === 'light') {
      await navigate('catalog')
      await page.getByLabel('Toggle theme').click()
      await page.mouse.move(0, 0)
    }
    for (const screen of screens) {
      const { route, chapter } = screen
      const size = ['Mobile', 'Mobile app'].includes(chapter)
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 }
      await page.setViewportSize(size)
      await navigate(route)
      await page.locator('[data-theme="' + theme + '"]').waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      const png = await page.screenshot({ animations: 'disabled', scale: 'css' })
      const data = await page.evaluate(
        async ({ src, width, height }) => {
          const image = new Image()
          image.src = 'data:image/png;base64,' + src
          await image.decode()
          if (image.width !== width || image.height !== height) throw Error('Wrong capture size')
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          canvas.getContext('2d').drawImage(image, 0, 0)
          return canvas.toDataURL('image/webp', 0.94)
        },
        { src: png.toString('base64'), ...size },
      )
      assert.match(data, /^data:image\/webp;base64,/)
      const path = theme + '/' + route + '.webp'
      await writeFile('references/' + path, Buffer.from(data.split(',')[1], 'base64'))
      if (theme === 'dark') rows.push({ ...screen, ...size, dark: path, light: 'light/' + route + '.webp' })
      console.log(theme, route)
    }
  }
  assert.deepEqual(errors, [])
  await writeFile('references/screens.json', JSON.stringify(rows, null, 2) + '\n')
} finally {
  await browser.close()
}
