import assert from 'node:assert/strict'

const store = new Map<string, string>()
const session = new Map<string, string>()

Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
    sessionStorage: {
      getItem: (key: string) => session.get(key) ?? null,
      setItem: (key: string, value: string) => session.set(key, String(value)),
      removeItem: (key: string) => session.delete(key),
      clear: () => session.clear(),
    },
  },
})

import {
  canShowSharePrompt,
  inDismissCooldown,
  markShownThisSession,
  SHARE_DISMISS_COOLDOWN_MS,
  SHARE_SESSION_SHOWN_KEY,
  SHARE_STORAGE_KEY,
} from '../src/components/ShareSoftPrompt'

const tests: Array<{ name: string; run: () => void }> = [
  {
    name: 'first-time visitors see the prompt only on eligible routes',
    run() {
      assert.equal(canShowSharePrompt('/'), true)
      assert.equal(canShowSharePrompt('/fees'), true)
      assert.equal(canShowSharePrompt('/ask'), false)
      assert.equal(canShowSharePrompt('/admin/analytics'), false)
    },
  },
  {
    name: 'dismissal persists for 24 hours and expires at the boundary',
    run() {
      const dismissedAt = 1700000000000
      store.set(SHARE_STORAGE_KEY, String(dismissedAt))

      assert.equal(inDismissCooldown(dismissedAt + 1), true)
      assert.equal(inDismissCooldown(dismissedAt + SHARE_DISMISS_COOLDOWN_MS - 1), true)
      assert.equal(inDismissCooldown(dismissedAt + SHARE_DISMISS_COOLDOWN_MS), false)
      assert.equal(canShowSharePrompt('/', dismissedAt + SHARE_DISMISS_COOLDOWN_MS), true)
    },
  },
  {
    name: 'the prompt appears at most once per browser session',
    run() {
      markShownThisSession()
      assert.equal(session.get(SHARE_SESSION_SHOWN_KEY), '1')
      assert.equal(canShowSharePrompt('/'), false)
    },
  },
  {
    name: 'invalid or future dismissal timestamps do not suppress the prompt',
    run() {
      const now = Date.now()
      for (const value of ['invalid', '-1', String(now + 100000)]) {
        store.set(SHARE_STORAGE_KEY, value)
        assert.equal(inDismissCooldown(now), false)
        assert.equal(canShowSharePrompt('/', now), true)
      }
    },
  },
]

for (const { name, run } of tests) {
  store.clear()
  session.clear()
  run()
  console.log(`  ✓ ${name}`)
}

console.log(`\nAll ${tests.length} Share Guide prompt tests passed.`)
