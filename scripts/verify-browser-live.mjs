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

    console.log('\n--- Test 2: Dismiss Share Prompt and Check Cooldown ---')
    // Click dismiss button on Share Guide
    await cdp.evaluate(`document.querySelector('[role="status"] button[aria-label="Dismiss"]')?.click()`)
    await delay(300)

    const shareClosed = await cdp.evaluate(`!document.querySelector('[role="status"]')`)
    console.log(`  Share prompt dismissed cleanly: ${shareClosed}`)
    if (!shareClosed) throw new Error('Share prompt did not close on dismiss')

    const shareStorage = await cdp.evaluate(`localStorage.getItem('nelfund-share-soft-v4')`)
    console.log(`  Share prompt 24h cooldown timestamp written: ${shareStorage} (finite: ${Number.isFinite(Number(shareStorage))})`)

    const shareDismissedAt = Number(shareStorage)
    if (!Number.isFinite(shareDismissedAt) || shareDismissedAt <= 0) {
      throw new Error('Share Guide dismissal did not persist its cooldown timestamp')
    }

    await cdp.send('Page.navigate', { url: 'http://localhost:4173/' })
    await delay(2200)
    const hiddenAfterReload = await cdp.evaluate(`!document.querySelector('[role="status"]')`)
    console.log(`  Share Guide remains dismissed after reload: ${hiddenAfterReload}`)
    if (!hiddenAfterReload) throw new Error('Share Guide reappeared during its session cooldown')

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

    // Dismiss the prompt and confirm its timestamp is still persisted on mobile.
    await cdp.evaluate(`document.querySelector('[role="status"] button[aria-label="Dismiss"]')?.click()`)
    await delay(300)
    const mobileDismissedAt = await cdp.evaluate(
      `Number(localStorage.getItem('nelfund-share-soft-v4'))`,
    )
    if (!Number.isFinite(mobileDismissedAt) || mobileDismissedAt <= 0) {
      throw new Error('Share Guide mobile dismissal did not persist its cooldown timestamp')
    }

    console.log('\n--- Test 4: /ask Workspace and AI Assistant ---')
    await cdp.evaluate('localStorage.clear(); sessionStorage.clear();')
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/ask' })

    await delay(2000)
    const askShare = await cdp.evaluate(`Boolean(document.querySelector('[role="status"]'))`)
    console.log(`  Share prompt suppressed on /ask (expected false): ${askShare}`)
    if (askShare) throw new Error('Share Guide unexpectedly appeared on /ask')

    const askReady = await cdp.evaluate(
      `Boolean(document.querySelector('input[placeholder="Ask anything about NELFUND"]'))`,
    )
    console.log(`  NELFUND question input rendered on /ask: ${askReady}`)
    if (!askReady) throw new Error('NELFUND AI assistant did not render on /ask')

    await cdp.evaluate(
      `Array.from(document.querySelectorAll('button')).find((button) => button.textContent?.includes('Is NELFUND loan application open?'))?.click()`,
    )
    let assistantReply = false
    for (let i = 0; i < 30; i++) {
      await delay(500)
      assistantReply = await cdp.evaluate(
        `Array.from(document.querySelectorAll('.flex.justify-start')).some((node) => node.textContent?.trim().length > 30)`,
      )
      if (assistantReply) break
    }
    console.log(`  NELFUND AI produced an assistant response: ${assistantReply}`)
    if (!assistantReply) throw new Error('NELFUND AI assistant did not produce a response')

    console.log('\n--- Test 5: Share Guide cooldown after route navigation ---')
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/fees' })
    await delay(2200)
    const feesShare = await cdp.evaluate(`Boolean(document.querySelector('[role="status"]'))`)
    if (!feesShare) throw new Error('Share Guide did not appear on an eligible route in a fresh session')
    await cdp.evaluate(`document.querySelector('[role="status"] button[aria-label="Dismiss"]')?.click()`)
    await delay(300)
    await cdp.send('Page.navigate', { url: 'http://localhost:4173/' })
    await delay(2200)
    const shareHiddenAfterNavigation = await cdp.evaluate(`!document.querySelector('[role="status"]')`)
    console.log(`  Share Guide stays suppressed after dismissal and navigation: ${shareHiddenAfterNavigation}`)
    if (!shareHiddenAfterNavigation) throw new Error('Share Guide cooldown failed across route navigation')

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
