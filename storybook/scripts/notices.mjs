import { readFile, writeFile } from 'node:fs/promises'

// Keep the source and font licenses with copies of the portable HTML.
const names = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/inter',
  '@fontsource-variable/jetbrains-mono',
]
const licenses = await Promise.all(
  names.map(async (name) => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8'))),
)
const project = await readFile('../LICENSE', 'utf8')
const html = await readFile('dist/index.html', 'utf8')
const notices = [project, ...licenses].join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const portable = html.replace('</body>', () => '<pre hidden id="licenses">' + notices + '</pre></body>')
await writeFile('dist/index.html', portable)
for (const [file, start] of [
  ['ContextDesk', 'home'],
  ['GrokPtah', 'command'],
]) {
  await writeFile(
    'dist/' + file + '.html',
    portable.replace('<head>', '<head><meta name="start-page" content="' + start + '">'),
  )
}
