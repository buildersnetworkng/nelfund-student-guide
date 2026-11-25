import { spawn } from 'node:child_process'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const chromePath = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
const browserExe = fs.existsSync(edgePath) ? edgePath : chromePath

const outDir = path.resolve('tests/screenshots')
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true })
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = ''
      res.on('data', (c) => (data += c))
      res.on('end', () => {
        try {
          resolve(JSON.parse(data))
        } catch (e) {
          reject(e)
        }
      })
    }).on('error', reject)
  })
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl
    this.id = 1
    this.callbacks = new Map()
    this.events = []
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl)
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve
      this.ws.onerror = reject
    })
    this.ws.onmessage = (msg) => {
      const parsed = JSON.parse(msg.data)
      if (parsed.id && this.callbacks.has(parsed.id)) {
        const { resolve, reject } = this.callbacks.get(parsed.id)
        this.callbacks.delete(parsed.id)
        if (parsed.error) reject(new Error(parsed.error.message || JSON.stringify(parsed.error)))
        else resolve(parsed.result)
      } else if (parsed.method) {
        this.events.push(parsed)
      }
    }
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++
      this.callbacks.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evaluate(expression) {
    const res = await this.send('Runtime.evaluate', { expression, returnByValue: true })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Eval error')
    }
    return res.result?.value
  }

  async screenshot(filePath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'))
    console.log(`  ✓ Saved screenshot: ${path.basename(filePath)} (${fs.statSync(filePath).size} bytes)`)
  }

  close() {
    try {
      this.ws?.close()
    } catch {}
  }
}

async function runLiveVerification() {
  console.log('Launching headless browser against live preview http://localhost:4173/ ...')
  const browserProc = spawn(browserExe, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank',
  ])

  try {
    let targets = null
    for (let i = 0; i < 30; i++) {
      await delay(500)
      try {
        targets = await httpGetJson('http://127.0.0.1:9222/json/list')
        if (targets && targets.length) break
      } catch {}
    }

    if (!targets || !targets.length) {
      throw new Error('Failed to connect to browser CDP port 9222')
    }

    const pageTarget = targets.find((t) => t.type === 'page') || targets[0]
    const cdp = new CdpClient(pageTarget.webSocketDebuggerUrl)
    await cdp.connect()

    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Console.enable')

    cdp.ws.addEventListener('message', (msg) => {
      try {
        const d = JSON.parse(msg.data)
        if (d.method === 'Runtime.consoleAPICalled') {
          console.log('[Browser Console]', d.params.type, ...d.params.args.map((a) => a.value || a.description))
        } else if (d.method === 'Runtime.exceptionThrown') {
          console.error('[Browser Error]', d.params.exceptionDetails)
        }
      } catch {}
    })

    console.log('\n--- Test 1: Desktop Homepage Live Popup Behavior ---')
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    })

    // Clear storage for fresh visitor
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/' })
    await delay(500)
    await cdp.evaluate('localStorage.clear(); sessionStorage.clear(); location.reload();')
    await delay(3000) // 1.5s delay + margin for Share prompt

    const debugState = await cdp.evaluate(`({
      bodyLength: document.body.innerHTML.length,
      shareKey: localStorage.getItem('nelfund-share-soft-v4'),
      shareSession: sessionStorage.getItem('nelfund-share-soft-shown-v4'),
      statusEl: Boolean(document.querySelector('[role="status"]')),
    })`)
    console.log('  Debug state:', debugState)
    const shareVisible = debugState.statusEl
    console.log(`  Share Guide prompt visible after 1.5s: ${shareVisible}`)
    if (!shareVisible) throw new Error('Share Guide prompt was not visible on Homepage')

    await cdp.screenshot(path.join(outDir, 'live-home-share-desktop.png'))

    console.log('\n--- Test 2: Dismiss Share Prompt & Verify BENIN.AI Reveal ---')
    // Click dismiss button on Share Guide
    await cdp.evaluate(`document.querySelector('[role="status"] button[aria-label="Dismiss"]')?.click()`)
    await delay(300)

    const shareClosed = await cdp.evaluate(`!document.querySelector('[role="status"]')`)
    console.log(`  Share prompt dismissed cleanly: ${shareClosed}`)
    if (!shareClosed) throw new Error('Share prompt did not close on dismiss')

    const shareStorage = await cdp.evaluate(`localStorage.getItem('nelfund-share-soft-v4')`)
    console.log(`  Share prompt 24h cooldown timestamp written: ${shareStorage} (finite: ${Number.isFinite(Number(shareStorage))})`)

    // Wait for BENIN.AI popup to reveal via promoGate grace (800ms)
    await delay(1200)

    const beninVisible = await cdp.evaluate(
      `Boolean(document.querySelector('aside[role="dialog"]')?.textContent?.includes('Explore BENIN.AI Official'))`,
    )
    console.log(`  BENIN.AI popup visible after Share dismiss: ${beninVisible}`)
    if (!beninVisible) throw new Error('BENIN.AI popup did not appear after Share prompt was dismissed')

    await cdp.screenshot(path.join(outDir, 'live-home-benin-desktop.png'))

    // Dismiss BENIN.AI
    await cdp.evaluate(`document.querySelector('aside[role="dialog"] button[aria-label*="Dismiss"]')?.click()`)
    await delay(300)

    const beninStateRaw = await cdp.evaluate(`localStorage.getItem('nsg_benin_popup_v2')`)
    console.log(`  BENIN.AI 48h cooldown state stored: ${beninStateRaw}`)
    const beninState = JSON.parse(beninStateRaw || '{}')
    if (!beninState.dismissedAt) throw new Error('BENIN.AI did not persist dismissedAt timestamp')

    console.log('\n--- Test 3: Mobile Viewport Presentation ---')
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    })

    // Reset storage to test mobile Share Guide display
    await cdp.evaluate('localStorage.clear(); sessionStorage.clear();')
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/' })
    await delay(2500)

    const mobileShare = await cdp.evaluate(
      `Boolean(document.querySelector('[role="status"] p')?.textContent?.includes('One student can help ten more'))`,
    )
    console.log(`  Mobile Share Guide popup visible: ${mobileShare}`)
    await cdp.screenshot(path.join(outDir, 'live-home-share-mobile.png'))

    // Dismiss share on mobile to view mobile BENIN popup
    await cdp.evaluate(`document.querySelector('[role="status"] button[aria-label="Dismiss"]')?.click()`)
    await delay(1200)

    const mobileBenin = await cdp.evaluate(
      `Boolean(document.querySelector('aside[role="dialog"]')?.textContent?.includes('Explore BENIN.AI Official'))`,
    )
    console.log(`  Mobile BENIN.AI popup visible: ${mobileBenin}`)
    await cdp.screenshot(path.join(outDir, 'live-home-benin-mobile.png'))

    console.log('\n--- Test 4: /ask Workspace Popup Behavior Without AI Question ---')
    // Reset session and cooldown to test /ask default appearance
    await cdp.evaluate('localStorage.clear(); sessionStorage.clear();')
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/ask' })

    // Verify Share Guide is NOT shown on /ask
    await delay(2000)
    const askShare = await cdp.evaluate(`Boolean(document.querySelector('[role="status"]'))`)
    console.log(`  Share prompt suppressed on /ask (expected false): ${askShare}`)
    if (askShare) throw new Error('Share Guide unexpectedly appeared on /ask')

    // Wait ~7s more (total ~9s) for BENIN.AI ~8s timer on /ask
    console.log('  Waiting 7s for BENIN.AI dwell timer on /ask...')
    await delay(7000)

    const askBenin = await cdp.evaluate(
      `Boolean(document.querySelector('aside[role="dialog"]')?.textContent?.includes('Explore BENIN.AI Official'))`,
    )
    console.log(`  BENIN.AI popup appeared on /ask without AI question: ${askBenin}`)
    if (!askBenin) throw new Error('BENIN.AI popup did not appear on /ask after 8s dwell delay')

    await cdp.screenshot(path.join(outDir, 'live-ask-benin-desktop.png'))

    console.log('\n--- Test 5: Cooldown Persistence Across Page Refresh & Navigation ---')
    // Dismiss BENIN on /ask
    await cdp.evaluate(`document.querySelector('aside[role="dialog"] button[aria-label*="Dismiss"]')?.click()`)
    await delay(400)

    // Reload /ask
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/ask' })
    await delay(3000)
    const reloadedAskBenin = await cdp.evaluate(`Boolean(document.querySelector('aside[role="dialog"]'))`)
    console.log(`  BENIN.AI remains suppressed after reload during cooldown: ${!reloadedAskBenin}`)
    if (reloadedAskBenin) throw new Error('BENIN.AI reappeared during active cooldown')

    // Navigate to /fees
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/fees' })
    await delay(2500)
    const feesBenin = await cdp.evaluate(`Boolean(document.querySelector('aside[role="dialog"]'))`)
    console.log(`  BENIN.AI remains suppressed across route navigation during cooldown: ${!feesBenin}`)
    if (feesBenin) throw new Error('BENIN.AI reappeared on /fees during active cooldown')

    console.log('\n✓ ALL LIVE BROWSER VERIFICATIONS PASSED!')
    cdp.close()
  } finally {
    browserProc.kill()
  }
}

runLiveVerification().catch((err) => {
  console.error('\n✗ Live verification failed:', err)
  process.exit(1)
})
