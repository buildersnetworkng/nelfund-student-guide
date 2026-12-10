import { getSource, sources } from '../data'
import { classifyIntent } from './intent'
import { retrieveEvidence, retrieveRelevantVideo } from './retrieve'
import type {
  GroundedAnswer, EvidenceItem, AnswerSource, AnswerVideo, IntentId, ConversationTurn, IntentResult,
} from './types'
import { diagnosticAssemble } from './diagnostics'
import { buildEscalationPlan, needsInstitutionForEscalation, resolveInstitutionFromText } from '../escalation'
import { understandPortalText } from './screenshotUnderstand'
import { playbookAnswer } from './playbook'
import { sanitizeGroundedAnswer } from '../copyHygiene'
import { deriveTrust, fallbackTrust } from './trust'

const OFFICIAL_PORTAL = 'https://portal.nelf.gov.ng/'
const OFFICIAL_SITE = 'https://nelf.gov.ng/'

function buildSources(evidence: EvidenceItem[]): AnswerSource[] {
  const out: AnswerSource[] = []
  const seen = new Set<string>()
  for (const e of evidence) {
    if (!e.source_id || seen.has(e.source_id)) continue
    seen.add(e.source_id)
    const s = getSource(e.source_id)
    if (s) out.push({ id: s.id, label: s.label, url: s.url, official: s.official })
    else out.push({ id: e.source_id, label: e.source_id, url: null, official: false })
  }
  if (out.length === 0 || !out.some((s) => s.official)) {
    const portal = sources.find((x) => x.id === 'nelfund-portal' || (x.official && x.scope === 'nelfund-wide'))
    if (portal && !seen.has(portal.id)) {
      out.push({ id: portal.id, label: portal.label, url: portal.url, official: portal.official })
    }
  }
  return out.sort((a, b) => Number(b.official) - Number(a.official))
}

function mapVideo(v: NonNullable<ReturnType<typeof retrieveRelevantVideo>>): AnswerVideo {
  return {
    id: v.id, title: v.title, url: v.url, channel: v.channel, source_type: v.source_type,
    verification_status: v.verification_status, warning: v.warning, freshness_note: v.freshness_note,
  }
}

function insufficientAnswer(intent: IntentId, intentMeta: IntentResult): GroundedAnswer {
  const clarifying: string[] = []
  if (intentMeta.entities.includes('school')) clarifying.push('Which institution are you applying from?')
  clarifying.push('What exact message or error does the portal show?')
  return {
    hasEvidence: false,
    intent,
    confidence: 0.35,
    trust: fallbackTrust('The request lacks enough supporting evidence for a verified answer.'),
    responseMode: 'conversation',
    problem: intentMeta.problem,
    answer:
      'I want to help with the right next step. Tell me the exact portal message, your institution, or what you are trying to do (login, registration window, missing information, contact school, draft an email, or current status). If you uploaded a screenshot, make sure the main text is readable.',
    whatThisMeans: null,
    nextActions: [
      `Official portal: ${OFFICIAL_PORTAL}`,
      `Official website: ${OFFICIAL_SITE}`,
      'You can also ask me to draft an email or find support contacts once I know your institution.',
    ],
    clarifyingQuestions: clarifying.slice(0, 2),
    evidence: [],
    sources: sources.filter((s) => s.official && s.scope === 'nelfund-wide').map((s) => ({ id: s.id, label: s.label, url: s.url, official: s.official })),
    video: null,
    insufficientReason: null,
    officialFallbackUrl: OFFICIAL_PORTAL,
    escalation: null,
  }
}

export function answerQuestion(
  question: string,
  institutionId: string | null = null,
  history?: ConversationTurn[],
): GroundedAnswer {
  return sanitizeGroundedAnswer(buildAnswer(question, institutionId, history))
}

function buildAnswer(
  question: string,
  institutionId: string | null = null,
  history?: ConversationTurn[],
): GroundedAnswer {
  const trimmed = question.trim()
  const screen = understandPortalText(trimmed)
  if (screen) {
    const intent =
      screen.kind === 'error'
        ? 'missing-information'
        : screen.kind === 'login' || screen.kind === 'signup'
          ? 'login-help'
          : screen.hasApplied === true
            ? 'pending-application'
            : screen.hasApplied === false
              ? 'how-to-apply'
              : 'current-information'
    return {
      hasEvidence: false,
      intent: intent as any,
      confidence: 0.45,
      trust: fallbackTrust('This screenshot is interpreted from local OCR without a structured evidence record.'),
      responseMode: 'conversation',
      problem: screen.exactError || screen.kind,
      answer: screen.explanation,
      whatThisMeans:
        screen.hasApplied === true
          ? 'You have applied (based on this screenshot).'
          : screen.hasApplied === false
            ? 'You have not applied yet (based on this screenshot).'
            : null,
      nextActions: [],
      clarifyingQuestions: screen.nextActions.slice(0, 2),
      evidence: [],
      sources: [
        { id: 'portal', label: 'NELFUND portal', url: OFFICIAL_PORTAL, official: true },
        { id: 'site', label: 'NELFUND website', url: OFFICIAL_SITE, official: true },
      ],
      video: null,
      insufficientReason: null,
      officialFallbackUrl: OFFICIAL_PORTAL,
      escalation: null,
    }
  }
  if (!trimmed) {
    return insufficientAnswer('unknown', {
      intent: 'unknown',
      confidence: 0,
      topics: [],
      problem: null,
      stage: 'unknown',
      entities: [],
      isTroubleshooting: false,
    })
  }
  const intentMeta = classifyIntent(trimmed, history)
  const { intent, confidence } = intentMeta
  const evidence = retrieveEvidence(intent, trimmed, institutionId)
  const strongEvidence = evidence.filter(
    (e) =>
      e.verification_status === 'verified' ||
      e.verification_status === 'may_change' ||
      e.verification_status === 'guidance',
  )

  if (
    (intent === 'academic-session' || intent === 'deadline') &&
    !strongEvidence.some((e) => e.verification_status === 'verified')
  ) {
    const assembled = diagnosticAssemble(intent, strongEvidence, intentMeta)
    return {
      hasEvidence: strongEvidence.length > 0,
      intent,
      confidence: deriveTrust({ evidence: strongEvidence, intentConfidence: confidence }).confidence,
      trust: deriveTrust({ evidence: strongEvidence, intentConfidence: confidence }),
      responseMode: 'conversation',
      problem: intentMeta.problem,
      answer: assembled.answer,
      whatThisMeans: null,
      nextActions: assembled.nextActions,
      clarifyingQuestions: assembled.clarifyingQuestions,
      evidence: strongEvidence,
      sources: buildSources(strongEvidence),
      video: null,
      insufficientReason: null,
      officialFallbackUrl: OFFICIAL_PORTAL,
      escalation: null,
    }
  }

  // Prefer curated playbook over generic insufficient for known intents
  if (strongEvidence.length === 0) {
    const pb = playbookAnswer(intent, {
      institutionName: null,
      problemSummary: intentMeta.problem,
      exactError: null,
      turnIndex: 0,
      lastAssistant: '',
      userText: trimmed,
      priorIntent: null,
    })
    if (pb && pb.length > 40) {
      return {
        hasEvidence: false,
        intent,
        confidence: 0.55,
        trust: fallbackTrust('A general playbook answer is not a verified evidence-backed answer.'),
        responseMode: 'conversation',
        problem: intentMeta.problem,
        answer: pb,
        whatThisMeans: null,
        nextActions: [
          `Official portal: ${OFFICIAL_PORTAL}`,
          `Official website: ${OFFICIAL_SITE}`,
        ],
        clarifyingQuestions: [],
        evidence: [],
        sources: sources.filter((s) => s.official && s.scope === 'nelfund-wide').map((s) => ({ id: s.id, label: s.label, url: s.url, official: s.official })),
        video: null,
        insufficientReason: 'A general playbook answer is not a verified evidence-backed answer.',
        officialFallbackUrl: OFFICIAL_PORTAL,
        escalation: null,
      }
    }
    return insufficientAnswer(intent, intentMeta)
  }

  const assembled = diagnosticAssemble(intent, strongEvidence, intentMeta)
  const videoRaw = retrieveRelevantVideo(intent, trimmed)

  let resolvedInstitutionId = institutionId
  if (!resolvedInstitutionId) {
    resolvedInstitutionId = resolveInstitutionFromText(trimmed)
  }
  if (!resolvedInstitutionId && history) {
    for (const turn of [...history].reverse()) {
      if (turn.role === 'user') {
        const found = resolveInstitutionFromText(turn.text)
        if (found) {
          resolvedInstitutionId = found
          break
        }
      }
    }
  }

  const escalation = buildEscalationPlan(intent, resolvedInstitutionId)

  const clarifyingQuestions = [...assembled.clarifyingQuestions]
  if (escalation?.needsInstitution && !clarifyingQuestions.some((q) => /school|institution/i.test(q))) {
    clarifyingQuestions.unshift('Which school do you attend?')
  }

  let answerText =
    assembled.answer || strongEvidence[0]?.body || 'See the related verified entries linked below for details.'
  if (escalation?.needsInstitution && needsInstitutionForEscalation(intent)) {
    answerText =
      answerText +
      ' To point you to the right office at your school, tell me which institution you attend.'
  }

  const trust = deriveTrust({ evidence: strongEvidence, intentConfidence: confidence })
  return {
    hasEvidence: true,
    intent,
    confidence: trust.confidence,
    trust,
    responseMode: 'conversation',
    problem: intentMeta.problem,
    answer: answerText,
    whatThisMeans: null,
    nextActions: assembled.nextActions,
    clarifyingQuestions: clarifyingQuestions.slice(0, 3),
    evidence: strongEvidence,
    sources: buildSources(strongEvidence),
    video: videoRaw ? mapVideo(videoRaw) : null,
    insufficientReason: null,
    officialFallbackUrl: OFFICIAL_PORTAL,
    escalation,
  }
}
