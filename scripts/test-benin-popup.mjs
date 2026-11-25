/**
 * Offline unit checks for BENIN popup cooldowns, session rules, and share gate.
 * Run: node scripts/test-benin-popup.mjs
 */
import assert from 'node:assert/strict'

const store = new Map()
const session = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
globalThis.sessionStorage = {
  getItem: (k) => (session.has(k) ? session.get(k) : null),
  setItem: (k, v) => session.set(k, String(v)),
  removeItem: (k) => session.delete(k),
}
globalThis.window = { dispatchEvent: () => {} }

const KEY = 'nsg_benin_popup_v2'
const SESSION_KEY = 'nsg_benin_popup_shown_v2'
const DISMISS_COOLDOWN_MS = 48 * 60 * 60 * 1000
const CLICK_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000
const SHARE_KEY = 'nelfund-share-soft-v4'
const SHARE_SESSION_KEY = 'nelfund-share-soft-shown-v4'
const SHARE_DISMISS_MS = 24 * 60 * 60 * 1000

let shareSoftOpen = false
let beninPopupOpen = false

function setShareSoftOpen(open) {
  shareSoftOpen = !!open
}
function isShareSoftOpen() {
  return shareSoftOpen
}
function setBeninPopupOpen(open) {
  beninPopupOpen = !!open
}
function isBeninPopupOpen() {
  return beninPopupOpen
}

function readState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { version: 2 }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) return { version: 2 }
    return parsed
  } catch {
    return { version: 2 }
  }
}
function writeState(partial) {
  const next = { ...readState(), ...partial, version: 2 }
  localStorage.setItem(KEY, JSON.stringify(next))
}
function wasShownThisSession() {
  return sessionStorage.getItem(SESSION_KEY) === '1'
}
function markShownThisSession() {
  sessionStorage.setItem(SESSION_KEY, '1')
}
function isInCooldown(now = Date.now()) {
  const s = readState()
  if (
    typeof s.clickedAt === 'number' &&
    Number.isFinite(s.clickedAt) &&
    s.clickedAt > 0 &&
    s.clickedAt <= now &&
    now - s.clickedAt < CLICK_COOLDOWN_MS
  ) {
    return true
  }
  if (
    typeof s.dismissedAt === 'number' &&
    Number.isFinite(s.dismissedAt) &&
    s.dismissedAt > 0 &&
    s.dismissedAt <= now &&
    now - s.dismissedAt < DISMISS_COOLDOWN_MS
  ) {
    return true
  }
  return false
}
function canShowPopup(pathname, now = Date.now()) {
  if (!pathname) return false
  if (pathname.startsWith('/admin')) return false
  if (wasShownThisSession()) return false
  if (isInCooldown(now)) return false
  if (isShareSoftOpen()) return false
  return true
}
function recordDismiss() {
  writeState({ dismissedAt: Date.now() })
  markShownThisSession()
}
function recordClick() {
  writeState({ clickedAt: Date.now() })
  markShownThisSession()
}
function recordImpression() {
  markShownThisSession()
}

function shareAlreadyDismissed(now = Date.now()) {
  try {
    const raw = localStorage.getItem(SHARE_KEY)
    if (!raw) return false
    const at = Number(raw)
    if (!Number.isFinite(at) || at <= 0 || at > now) return false
    return now - at < SHARE_DISMISS_MS
  } catch {
    return false
  }
}
function canShowShare(pathname, now = Date.now()) {
  const skip = ['/admin', '/ask']
  if (skip.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false
  if (sessionStorage.getItem(SHARE_SESSION_KEY) === '1') return false
  if (shareAlreadyDismissed(now)) return false
  if (isBeninPopupOpen()) return false
  return true
}

// --- BENIN: eligible by default ---
assert.equal(canShowPopup('/'), true)
assert.equal(canShowPopup('/ask'), true)
assert.equal(canShowPopup('/admin'), false)
assert.equal(canShowPopup('/admin/analytics'), false)

// Session dedup
markShownThisSession()
assert.equal(canShowPopup('/'), false)
session.clear()
assert.equal(canShowPopup('/'), true)

// Dismiss → 48h cooldown; survives "navigation" (session clear only)
recordDismiss()
assert.equal(canShowPopup('/ask'), false)
session.clear()
assert.equal(isInCooldown(), true)
assert.equal(canShowPopup('/'), false)

// 24h later: still blocked by 48h dismiss cooldown
assert.equal(canShowPopup('/', Date.now() + 24 * 3600 * 1000), false)

// After ~48h dismiss cooldown expires, eligible again
writeState({ dismissedAt: Date.now() - DISMISS_COOLDOWN_MS - 1000 })
session.clear()
assert.equal(canShowPopup('/faq'), true)

// CTA click → 7d cooldown (still blocked after 48h)
store.clear()
session.clear()
recordClick()
assert.equal(canShowPopup('/videos'), false)
session.clear()
writeState({ clickedAt: Date.now() - DISMISS_COOLDOWN_MS - 1000 }) // 48h+ later, click still active
assert.equal(isInCooldown(), true)
assert.equal(canShowPopup('/'), false)
writeState({ clickedAt: Date.now() - CLICK_COOLDOWN_MS - 1000 })
session.clear()
assert.equal(canShowPopup('/'), true)

// Share soft open blocks Benin (no overlap)
store.clear()
session.clear()
setShareSoftOpen(true)
assert.equal(canShowPopup('/'), false)
setShareSoftOpen(false)
assert.equal(canShowPopup('/'), true)

// Benin open blocks Share soft (no overlap)
setBeninPopupOpen(true)
assert.equal(canShowShare('/'), false)
setBeninPopupOpen(false)
assert.equal(canShowShare('/'), true)

// Impression marks session (no double show same session)
recordImpression()
assert.equal(wasShownThisSession(), true)
assert.equal(canShowPopup('/ask'), false)

// --- Share soft prompt eligibility (home) ---
store.clear()
session.clear()
assert.equal(canShowShare('/'), true)
assert.equal(canShowShare('/fees'), true)
assert.equal(canShowShare('/ask'), false)
assert.equal(canShowShare('/admin'), false)
localStorage.setItem(SHARE_KEY, String(Date.now()))
assert.equal(canShowShare('/'), false)
localStorage.setItem(SHARE_KEY, String(Date.now() - SHARE_DISMISS_MS - 1000))
assert.equal(canShowShare('/'), true)

// Coexistence: share eligible on home does not permanently disable Benin
store.clear()
session.clear()
setShareSoftOpen(false)
setBeninPopupOpen(false)
assert.equal(canShowShare('/'), true)
assert.equal(canShowPopup('/'), true)

console.log('All benin popup + share gate unit checks passed.')
