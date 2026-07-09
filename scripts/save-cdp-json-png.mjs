import fs from 'node:fs'
import path from 'node:path'

const [, , jsonPath, outPath] = process.argv
if (!jsonPath || !outPath) {
  console.error('Usage: node save-cdp-json-png.mjs <cdp-response.json> <out.png>')
  process.exit(1)
}

const raw = fs.readFileSync(jsonPath, 'utf8')
const parsed = JSON.parse(raw)
const b64 = parsed.data ?? parsed.result?.data
if (!b64) {
  console.error('No base64 data in JSON')
  process.exit(1)
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, Buffer.from(b64, 'base64'))
console.log('saved', outPath, fs.statSync(outPath).size, 'bytes')
