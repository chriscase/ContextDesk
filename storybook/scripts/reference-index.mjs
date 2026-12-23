// Turn the same data used by the implementation viewer into an offline design index.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => readFileSync(resolve(root, file), 'utf8')
const screens = JSON.parse(read('references/screens.json'))
const chapters = new Set(screens.map(({ chapter }) => chapter))
const seen = new Set()
const epics = ['01-foundations', '02-contextdesk', '03-spaces', '04-grokptah', '05-mobile', '06-mobile-app']
const items = []
for (const epic of epics) {
  const file = 'plan/' + epic + '.md'
  for (const section of read(file).split(/^## /m).slice(1)) {
    const [heading] = section.split('\n')
    const keys = section
      .match(/^- \*\*Screens\*\* (.+)$/m)[1]
      .split(' ')
      .map((key) => key.slice(1))
    const anchor = heading
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/ /g, '-')
    items.push({ id: heading.split(' ')[0], keys, file, anchor })
  }
}
const specFor = (chapter) =>
  chapter === 'GrokPtah'
    ? 'grokptah'
    : chapter === 'Mobile'
      ? 'mobile'
      : chapter === 'Mobile app'
        ? 'mobile-app'
        : 'contextdesk'
const lines = [
  '# Design references',
  '',
  'These images show the initial viewport of each interactive study, using synthetic data at 100% scale. Follow the screen name for the implementation notes and the story IDs for the acceptance criteria.',
  '',
  'Desktop and browser views use 1440 × 900 CSS pixels. Phone views use 390 × 844. Reference images show design targets. Capture the real app separately when implementing a change.',
  '',
  '[Implementation guide](../HANDOFF.md) · [Design tokens](../design/TOKENS.md) · [Illustrations and marks](../art/README.md) · [Capture manifest](screens.json)',
]
for (const chapter of chapters) {
  lines.push('', '## ' + chapter, '', '| Screen | Dark | Light | Stories |', '| --- | --- | --- | --- |')
  const spec = specFor(chapter)
  const doc = read('specs/' + spec + '.md')
  for (const { route, title, dark, light, width, height } of screens.filter((s) => s.chapter === chapter)) {
    if (chapter === 'Mobile app') {
      assert.match(route, /^app-[a-z]+(?:-[a-z]+)*$/)
      assert.ok(route.length <= 16, 'Mobile app route too long ' + route)
      assert.deepEqual([width, height], [390, 844])
    } else {
      assert.match(route, /^[a-z]+$/)
    }
    assert.ok(!seen.has(route), 'Duplicate ' + route)
    seen.add(route)
    assert.ok(doc.split('\n').includes('## ' + route), 'Missing spec for ' + route)
    for (const [theme, path] of [
      ['dark', dark],
      ['light', light],
    ]) {
      assert.equal(path, theme + '/' + route + '.webp')
      const image = readFileSync(resolve(root, 'references', path))
      const kind = image.subarray(8, 16).toString()
      assert.ok(['WEBPVP8X', 'WEBPVP8 '].includes(kind), path)
      const extended = kind.endsWith('X')
      assert.equal(extended ? image.readUIntLE(24, 3) + 1 : image.readUInt16LE(26) & 0x3fff, width, path)
      assert.equal(extended ? image.readUIntLE(27, 3) + 1 : image.readUInt16LE(28) & 0x3fff, height, path)
    }
    const links = items
      .filter((s) => s.keys.includes(route))
      .map(({ id, file, anchor }) => '[' + id + '](../' + file + '#' + anchor + ')')
    assert.ok(links.length, 'Unlinked screen ' + route)
    lines.push(
      '| [' +
        title +
        '](../specs/' +
        spec +
        '.md#' +
        route +
        ') | [Dark](' +
        dark +
        ') | [Light](' +
        light +
        ') | ' +
        links.join(' · ') +
        ' |',
    )
  }
}
for (const item of items) for (const key of item.keys) assert.ok(seen.has(key), 'Unknown ' + key)
const page = lines.join('\n') + '\n'
if (process.argv.includes('--check')) {
  assert.ok(
    read('references/README.md') === page,
    'Run npm run index:references to update the reference index',
  )
} else {
  writeFileSync(resolve(root, 'references/README.md'), page)
}
console.log(
  'Verified ' +
    seen.size +
    ' screen specifications, ' +
    seen.size * 2 +
    ' viewport captures and ' +
    items.length +
    ' implementation stories.',
)
