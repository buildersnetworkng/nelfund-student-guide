import { execSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'

const edgePath = 'C:\\Program Files (x86)\\Microsoft\Edge\\Application\\msedge.exe'
const chromePath = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
const browserPath = fs.existsSync(edgePath) ? edgePath : chromePath

const outDir = path.resolve('tests/screenshots')
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true })
}

const shareHtml = 'file:///' + path.resolve('tests/visual-share.html').replace(/\\/g, '/')
const beninHtml = 'file:///' + path.resolve('tests/visual-benin.html').replace(/\\/g, '/')

const captures = [
  {
    name: 'share-popup-desktop.png',
    url: shareHtml,
    width: 1280,
    height: 800,
  },
  {
    name: 'share-popup-mobile.png',
    url: shareHtml,
    width: 390,
    height: 844,
  },
  {
    name: 'benin-popup-desktop.png',
    url: beninHtml,
    width: 1280,
    height: 800,
  },
  {
    name: 'benin-popup-mobile.png',
    url: beninHtml,
    width: 390,
    height: 844,
  },
]

for (const cap of captures) {
  const outFile = path.join(outDir, cap.name)
  console.log(`Capturing ${cap.name} (${cap.width}x${cap.height})...`)
  const cmd = `"${browserPath}" --headless --disable-gpu --screenshot="${outFile}" --window-size=${cap.width},${cap.height} --virtual-time-budget=2000 "${cap.url}"`
  try {
    execSync(cmd, { stdio: 'ignore', timeout: 30000 })
    if (fs.existsSync(outFile) && fs.statSync(outFile).size > 0) {
      console.log(`  ✓ Saved ${cap.name} (${fs.statSync(outFile).size} bytes)`)
    } else {
      console.error(`  ✗ Failed to save ${cap.name}`)
    }
  } catch (err) {
    console.error(`  ✗ Error capturing ${cap.name}:`, err.message)
  }
}

console.log('Screenshots generation complete.')
