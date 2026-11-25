/**
 * Lightweight in-memory coordination so Share soft prompt and BENIN popup
 * do not stack on the same viewport at the same time.
 * In-memory only (resets on full page reload; persistent session and dismissal cooldowns apply via localStorage/sessionStorage).
 */

let shareSoftOpen = false
let beninPopupOpen = false

export function setShareSoftOpen(open: boolean) {
  shareSoftOpen = !!open
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nsg:share-soft-visibility', { detail: { open: shareSoftOpen } }))
    }
  } catch {
    /* ignore */
  }
}

export function isShareSoftOpen(): boolean {
  return shareSoftOpen === true
}

export function setBeninPopupOpen(open: boolean) {
  beninPopupOpen = !!open
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nsg:benin-popup-visibility', { detail: { open: beninPopupOpen } }))
    }
  } catch {
    /* ignore */
  }
}

export function isBeninPopupOpen(): boolean {
  return beninPopupOpen === true
}

export function isAnyPopupOpen(): boolean {
  return shareSoftOpen || beninPopupOpen
}

