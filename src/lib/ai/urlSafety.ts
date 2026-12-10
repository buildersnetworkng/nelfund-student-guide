export type UrlSafetyStatus = 'official' | 'external' | 'shortened' | 'suspicious' | 'malformed'

export type UrlSafetyResult = {
  raw: string
  normalized: string | null
  hostname: string | null
  status: UrlSafetyStatus
  reason: string
}

// This is intentionally an exact-host allowlist. Subdomains are not inferred.
const OFFICIAL_HOSTS = new Set([
  'nelf.gov.ng',
  'portal.nelf.gov.ng',
  'nelfund.esupport.ng',
])

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rebrand.ly',
  'cutt.ly',
  'is.gd',
  'shorturl.at',
])

const REDIRECT_PARAMETERS =
  /^(?:url|uri|redirect|redirect_uri|redirect_url|return|return_to|next|dest|destination|continue|go|to)$/i

const URL_TOKEN =
  /(?:https?:\/\/[^\s<>"'`)\]]+|(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?)+(?:\/[^\s<>"'`)\]]*)?)/gi

function trimPunctuation(raw: string): string {
  return raw.replace(/[.,!?;:]+$/g, '')
}

function hasSuspiciousRedirect(url: URL): boolean {
  for (const [key, value] of url.searchParams) {
    if (!REDIRECT_PARAMETERS.test(key)) continue
    try {
      const target = new URL(value)
      if (target.hostname && target.hostname !== url.hostname) return true
    } catch {
      if (/^(?:\/{2}|[a-z][a-z0-9+.-]*:)/i.test(value)) return true
    }
  }
  return false
}

function looksDeceptive(hostname: string): boolean {
  const compact = hostname.replace(/\./g, '')
  return (
    hostname.includes('xn--') ||
    compact.includes('nelfund') ||
    compact.includes('nelfgov') ||
    hostname.endsWith('.nelf.gov.ng') ||
    hostname.endsWith('.portal.nelf.gov.ng') ||
    hostname.endsWith('.nelfund.esupport.ng')
  )
}

export function extractUrlCandidates(text: string): string[] {
  const matches = (text || '').match(URL_TOKEN) || []
  return [...new Set(matches.map(trimPunctuation))]
}

export function evaluateUrl(rawInput: string): UrlSafetyResult {
  const raw = trimPunctuation(rawInput)
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`

  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    return {
      raw,
      normalized: null,
      hostname: null,
      status: 'malformed',
      reason: 'The URL is malformed or ambiguous.',
    }
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, '')
  const normalized = `${url.protocol}//${hostname}${url.port ? `:${url.port}` : ''}${url.pathname}${url.search}${url.hash}`

  if (url.username || url.password) {
    return {
      raw,
      normalized,
      hostname,
      status: 'suspicious',
      reason: 'The URL contains userinfo that can disguise its destination.',
    }
  }

  if (url.protocol !== 'https:' || (url.port && url.port !== '443')) {
    return {
      raw,
      normalized,
      hostname,
      status: 'suspicious',
      reason: 'The URL uses an insecure protocol or nonstandard port.',
    }
  }

  if (SHORTENER_HOSTS.has(hostname)) {
    return {
      raw,
      normalized,
      hostname,
      status: 'shortened',
      reason: 'The shortened link hides its actual destination.',
    }
  }

  if (hasSuspiciousRedirect(url)) {
    return {
      raw,
      normalized,
      hostname,
      status: 'suspicious',
      reason: 'The URL contains an external redirect parameter.',
    }
  }

  if (OFFICIAL_HOSTS.has(hostname)) {
    return {
      raw,
      normalized,
      hostname,
      status: 'official',
      reason: 'The hostname is on the explicit NELFUND official-host allowlist.',
    }
  }

  if (looksDeceptive(hostname)) {
    return {
      raw,
      normalized,
      hostname,
      status: 'suspicious',
      reason: 'The hostname resembles an official NELFUND host but is not on the allowlist.',
    }
  }

  return {
    raw,
    normalized,
    hostname,
    status: 'external',
    reason: 'The URL is external and is not an official NELFUND source.',
  }
}

export function assessUrls(text: string): UrlSafetyResult[] {
  return extractUrlCandidates(text).map(evaluateUrl)
}
