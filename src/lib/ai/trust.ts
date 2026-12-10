import type { EvidenceItem } from './types'

export type TrustLevel = 'verified' | 'reported' | 'heuristic' | 'fallback'

/**
 * Trust tiers:
 * - verified: supporting evidence has a verified source.
 * - reported: official/general guidance or reported information that is not independently verified.
 * - heuristic: local interpretation or calculation without an evidence record.
 * - fallback: no supporting evidence; useful guidance only.
 */
export interface TrustMetadata {
  level: TrustLevel
  hasEvidence: boolean
  confidence: number
  insufficientReason: string | null
  evidenceIds: string[]
}

export type TrustInput = {
  evidence?: EvidenceItem[]
  intentConfidence?: number
  conflicting?: boolean
  reason?: string | null
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function roundConfidence(value: number): number {
  return Math.round(clamp(value, 0, 1) * 100) / 100
}

export function fallbackTrust(reason: string): TrustMetadata {
  return {
    level: 'fallback',
    hasEvidence: false,
    confidence: 0.35,
    insufficientReason: reason,
    evidenceIds: [],
  }
}

export function deriveTrust({
  evidence = [],
  intentConfidence = 0,
  conflicting = false,
  reason = null,
}: TrustInput): TrustMetadata {
  if (evidence.length === 0) {
    return fallbackTrust(reason || 'No supporting evidence was available for this answer.')
  }

  const verifiedCount = evidence.filter((item) => item.verification_status === 'verified').length
  const changeableCount = evidence.filter(
    (item) => item.verification_status === 'may_change' || item.verification_status === 'guidance',
  ).length
  const level: TrustLevel =
    conflicting ? 'heuristic' : verifiedCount > 0 ? 'verified' : changeableCount > 0 ? 'reported' : 'heuristic'

  const sourceReliability = level === 'verified' ? 0.88 : level === 'reported' ? 0.58 : 0.42
  const relevance = clamp(intentConfidence, 0, 1)
  const consistency = conflicting ? 0.35 : 1
  const confidence = roundConfidence(
    sourceReliability * 0.55 + relevance * 0.3 + consistency * 0.15,
  )

  return {
    level,
    hasEvidence: true,
    confidence: level === 'verified' ? clamp(confidence, 0.55, 0.9) : clamp(confidence, 0.35, 0.7),
    insufficientReason:
      reason ||
      (conflicting
        ? 'The available evidence conflicts; confirm the current answer with an official source.'
        : level === 'verified'
          ? null
          : 'The supporting information is reported or heuristic rather than independently verified.'),
    evidenceIds: evidence.map((item) => item.id),
  }
}

export function normalizeTrust(
  trust:
    | TrustMetadata
    | {
        hasEvidence?: boolean
        confidence?: number
        insufficientReason?: string | null
      }
    | undefined,
  fallbackReason = 'No supporting evidence was available for this answer.',
): TrustMetadata {
  if (!trust) return fallbackTrust(fallbackReason)

  const hasEvidence = 'level' in trust ? trust.hasEvidence : trust.hasEvidence === true
  if (!hasEvidence) {
    return {
      ...fallbackTrust(trust.insufficientReason || fallbackReason),
      confidence: roundConfidence(clamp(trust.confidence ?? 0.35, 0, 0.45)),
    }
  }

  const level = 'level' in trust ? trust.level : 'heuristic'
  const evidenceIds = 'evidenceIds' in trust ? trust.evidenceIds : []
  if (evidenceIds.length === 0) {
    return fallbackTrust(trust.insufficientReason || fallbackReason)
  }
  return {
    level,
    hasEvidence: true,
    confidence: roundConfidence(
      clamp(trust.confidence ?? 0.55, 0.35, level === 'verified' ? 0.9 : 0.7),
    ),
    insufficientReason: trust.insufficientReason || null,
    evidenceIds,
  }
}
