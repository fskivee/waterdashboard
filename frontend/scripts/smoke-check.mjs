// Post-build smoke check: the built page's assets exist and the shipped index is usable.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const fail = (message) => {
  console.error(`smoke check failed: ${message}`)
  process.exit(1)
}

const html = readFileSync(join(dist, 'index.html'), 'utf-8')
const assets = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((m) => m[1])
if (assets.length === 0) fail('index.html references no relative assets (is base still "./"?)')
for (const asset of assets) {
  if (!existsSync(join(dist, asset))) fail(`index.html references missing ${asset}`)
}

const indexPath = join(dist, 'data', 'index.json')
if (!existsSync(indexPath)) fail('dist/data/index.json is missing: run the pipeline before building')
const index = JSON.parse(readFileSync(indexPath, 'utf-8'))
if (index.schemaVersion !== 1) fail(`unexpected schemaVersion ${index.schemaVersion}`)
if (!index.stations?.length) fail('the index has no Stations')

console.log(`smoke check ok: ${assets.length} assets, ${index.stations.length} Stations, as of ${index.asOf}`)
