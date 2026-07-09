/**
 * Saves a base64 PNG (from CDP Page.captureScreenshot) to the attendance-modal folder.
 * Usage: node scripts/capture-drawer-screenshot.mjs <filename.png> <path-to.b64>
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'docs/features/screenshots/attendance-modal')

const [, , filename, b64Path] = process.argv
if (!filename || !b64Path) {
  console.error('Usage: node capture-drawer-screenshot.mjs <filename.png> <b64.txt>')
  process.exit(1)
}

const b64 = fs.readFileSync(b64Path, 'utf8').trim()
const outPath = path.join(outDir, filename)
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(outPath, Buffer.from(b64, 'base64'))
console.log('saved', outPath, fs.statSync(outPath).size, 'bytes')
