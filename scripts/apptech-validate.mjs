import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArchive, parseCatalog, summarize } from '../src/lib/apptech/model.ts'

const candidate = process.argv[2]
if (candidate) {
  const parsed = parseCatalog(JSON.parse(readFileSync(candidate, 'utf-8')))
  process.stdout.write(JSON.stringify({ date: parsed.date, ...summarize(parsed) }) + '\n')
} else {
  const root = fileURLToPath(new URL('../src/lib/apptech/', import.meta.url))
  const historyDir = `${root}history/`
  const latestRaw = JSON.parse(readFileSync(`${root}catalog.json`, 'utf-8'))
  const indexRaw = JSON.parse(readFileSync(`${historyDir}index.json`, 'utf-8'))
  const files = {}
  for (const name of readdirSync(historyDir)) {
    if (/^\d{4}-\d{2}-\d{2}\.json$/.test(name)) files[name.slice(0, 10)] = JSON.parse(readFileSync(`${historyDir}${name}`, 'utf-8'))
  }
  const archive = parseArchive(latestRaw, indexRaw, files)
  const registry = readFileSync(`${root}archive-files.ts`, 'utf-8')
  const registered = [...registry.matchAll(/from '\.\/history\/(\d{4}-\d{2}-\d{2})\.json'/g)].map(match => match[1])
  if (registered.length !== archive.dates.length || registered.some(date => !archive.dates.includes(date))) throw Error('archive-files.ts is out of sync; run scripts/apptech-publish.mjs')
  process.stdout.write(JSON.stringify({ date: archive.latest.date, ...summarize(archive.latest), historyDates: archive.dates, historyCount: archive.dates.length }) + '\n')
}
