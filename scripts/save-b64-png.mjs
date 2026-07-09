import fs from 'node:fs'

const [, , outPath, b64Path] = process.argv
if (!outPath || !b64Path) {
  console.error('Usage: node save-b64-png.mjs <out.png> <b64.txt>')
  process.exit(1)
}

const b64 = fs.readFileSync(b64Path, 'utf8').trim()
fs.mkdirSync(outPath.replace(/[/\\][^/\\]+$/, ''), { recursive: true })
fs.writeFileSync(outPath, Buffer.from(b64, 'base64'))
console.log('saved', outPath)
