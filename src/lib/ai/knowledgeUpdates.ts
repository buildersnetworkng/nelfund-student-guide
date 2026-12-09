export type KnowledgeUpdateVerification = 'verified' | 'reported-unverified'

export type KnowledgeUpdate = {
  topic: string
  description: string
  reportedDate: string
  source: string
  verificationStatus: KnowledgeUpdateVerification
  academicSession: string
  lastCheckedDate: string
  limitations: string
  recommendedStudentAction: string
}

const LAST_CHECKED = '2026-12-08'

export const KNOWLEDGE_UPDATES: KnowledgeUpdate[] = [
  {
    topic: 'Fee disputes',
    description: 'Institutional fee discrepancies may be raised on the Fee Disputes section before submission. A reported N190,000 to N195,000 adjustment is only an example and not a universal adjustment.',
    reportedDate: '2026-10-17',
    source: 'Student/portal report; not independently verified',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Institution, programme, and session-specific fee schedules can differ.',
    recommendedStudentAction: 'Compare the portal amount with your bursary fee schedule, then open Menu > Disputes or Fee Disputes while the application is still pending.',
  },
  {
    topic: 'Pay School',
    description: 'Pay School is a portal submission/continuation step. It is not by itself proof that the school has received money.',
    reportedDate: '2026-10-17',
    source: 'Reported portal guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'The live effect depends on the exact portal prompt and institutional records.',
    recommendedStudentAction: 'Follow only the official portal instruction, save the confirmation, and ask the bursary to confirm receipt.',
  },
  {
    topic: 'SENT_TO_INSTITUTION',
    description: 'SENT_TO_INSTITUTION indicates a status reported by a payment workflow, but it does not by itself prove the institution has posted or cleared the funds.',
    reportedDate: '2026-10-17',
    source: 'Reported portal/payment status',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'This status may not mean receipt or posting by the school.',
    recommendedStudentAction: 'Confirm the exact status with the bursary and recheck the Institutional Loans row.',
  },
  {
    topic: 'PAYMENT_ACCEPTED',
    description: 'PAYMENT_ACCEPTED indicates acceptance in a payment workflow. It is distinct from confirmed delivery to or reconciliation by the institution.',
    reportedDate: '2026-10-17',
    source: 'Reported payment status',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Acceptance does not establish clearing, ledger posting, or a zero balance.',
    recommendedStudentAction: 'Ask the bursary for the receipt/reference and check whether the balance is updated.',
  },
  {
    topic: 'Bank verification and BVN errors',
    description: 'BVN or bank-name mismatches can be technical or record matching issues and are not automatically evidence of an outage.',
    reportedDate: '2026-10-17',
    source: 'Reported student guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'The exact reason can require identity, bank, or profile record checks.',
    recommendedStudentAction: 'Check name consistency and retry from the official portal. Do not share BVN, OTP, PIN, or passwords.',
  },
  {
    topic: 'Institutional fee schedules',
    description: 'Institutional fee schedules are institution-specific. Portal figures and student fee bills may differ until the school and session records are reconciled.',
    reportedDate: '2026-10-17',
    source: 'Reported campus guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'This guide cannot publish a national fee schedule.',
    recommendedStudentAction: 'Obtain the official programme/session fee schedule from the bursary and compare it with the portal.',
  },
  {
    topic: 'With Institution and With NELFUND',
    description: 'These status labels describe a reported workflow location. They do not independently prove approval or payment.',
    reportedDate: '2026-10-17',
    source: 'Reported portal statuses',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Exact next steps vary and the live portal is authoritative for the account.',
    recommendedStudentAction: 'Read the full row and exact message on the official portal, then contact the institution or support if instructions are unclear.',
  },
  {
    topic: 'Reapplication',
    description: 'Reapplication and institutional-fee processing must be checked carefully; cancellation or a prior application does not prove that funds were released.',
    reportedDate: '2026-10-17',
    source: 'Reported portal guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Do not submit duplicate applications unless the portal or official support explicitly instructs it.',
    recommendedStudentAction: 'Check Loans, Pending and disbursement history; use official support for unresolved reapplication instructions.',
  },
  {
    topic: 'Official support tickets',
    description: 'Use the official e-support ticket form for tracked application, verification, or disbursement issues.',
    reportedDate: '2026-10-17',
    source: 'https://nelfund.esupport.ng/create',
    verificationStatus: 'verified',
    academicSession: 'All open cycles',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'A ticket does not guarantee an immediate reply or an outcome.',
    recommendedStudentAction: 'Describe the exact problem, institution, session, and status; attach a screenshot without sensitive IDs.',
  },
  {
    topic: '2026/2027 academic-session updates',
    description: 'Institution record updates can lag. A failed submission or missing session record is not automatically proof of ineligibility.',
    reportedDate: '2026-10-17',
    source: 'Reported institutional record guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'The school must have opened a session and uploaded or matched records for the live cycle.',
    recommendedStudentAction: 'Refresh the portal and ask campus ICT/registry/NELFUND desk to confirm session records.',
  },
  {
    topic: 'Upkeep loan configuration',
    description: 'Institutional fees and upkeep are separate components. A reported upkeep amount of N20,000 is referenced as current historical guidance but must be confirmed live.',
    reportedDate: '2026-10-17',
    source: 'Handover report; official portal should be checked',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Selecting upkeep does not guarantee payment or a fixed bank-credit date.',
    recommendedStudentAction: 'Review the Upkeep row and bank profile; do not budget on an unverified guarantee.',
  },
  {
    topic: 'Bank/account profile reset',
    description: 'Bank/account details may require a profile update or reset. The reported two-attempt limit has not been independently verified.',
    reportedDate: '2026-10-17',
    source: 'Reported portal guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Attempt limits or reset rules may change.',
    recommendedStudentAction: 'Use the official portal carefully and verify the live limit before attempting a reset.',
  },
  {
    topic: 'Application deadline',
    description: 'A December 31 deadline was reported, but this guide does not present it as current until independently confirmed.',
    reportedDate: '2026-10-17',
    source: 'Reported handover guidance',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Deadlines can change or expire and institutional sessions can close separately.',
    recommendedStudentAction: 'Confirm the live window on the official portal and website.',
  },
  {
    topic: 'Registered email change',
    description: 'clientsupport@nelf.gov.ng was reported as an email-support address for account/email issues. The change process must be confirmed by the official channel.',
    reportedDate: '2026-10-17',
    source: 'https://nelf.gov.ng/ and reported handover',
    verificationStatus: 'reported-unverified',
    academicSession: 'All open cycles',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'Do not share OTP, PIN, passwords, BVN, or private account documents in chat.',
    recommendedStudentAction: 'Use Forgot Password first, avoid duplicate accounts, and contact official support only for unresolved identity/account changes.',
  },
  {
    topic: 'Loan repayment responsibility',
    description: 'NELFUND support is a loan subject to applicable repayment terms. It is not free money or a grant.',
    reportedDate: '2026-10-17',
    source: 'Official NELFUND loan policy',
    verificationStatus: 'verified',
    academicSession: 'All cycles',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'No interest rate, grace period, or personal repayment date is invented here.',
    recommendedStudentAction: 'Review applicable official repayment terms and keep personal records.',
  },
  {
    topic: 'Beneficiary privacy',
    description: 'A reported November 10 statement concerned privacy or publication of beneficiary names. The guide does not expose or fabricate beneficiary lists.',
    reportedDate: '2026-11-10',
    source: 'Reported handover statement',
    verificationStatus: 'reported-unverified',
    academicSession: '2026/2027',
    lastCheckedDate: LAST_CHECKED,
    limitations: 'No current official beneficiary-privacy policy is assumed.',
    recommendedStudentAction: 'Do not publish or request personal beneficiary lists; use the official privacy/channel guidance.',
  },
]

export function matchKnowledgeUpdates(text: string): { intent: string; text: string; evidence: string } | null {
  const t = (text || '').trim().toLowerCase()
  if (!t) return null

  // Preserve the existing journey/playbook answers for account and timing cases.
  if (
    /pay\s*school.{0,50}(re-?apply|reapplication)|re-?apply.{0,50}pay\s*school|verified.{0,50}(not\s*(receive|received)|no\s*(money|payment))|upkeep.{0,40}(start(ed)?|timing|payment.{0,20}started|money.{0,20}never)/i.test(
      t,
    )
  ) {
    return null
  }
  if (/payment.{0,30}(started|start|arrived)|upkeep.{0,30}(started|start|timing)/i.test(t)) {
    return null
  }

  if (/fee\s*disput|wrong\s*(school\s*)?fees?|school\s*fees?\s*(amount\s*)?(?:different|not\s+the\s+same)|fee\s*amount.*different|190,?000|195,?000|fee\s*schedule/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Fee disputes')!
    return { intent: 'pending-application', evidence: 'reported-unverified', text: formatUpdate(item, [
      'Open the portal, go to Menu > Disputes / Fee Disputes, and compare the shown amount with your bursary’s official schedule.',
      'Raise a dispute before Submit where the fee shown does not match the real charges.',
    ]) }
  }
  if (/pay\s*school|sent_to_institution|payment_accepted|received\s*(the\s*)?money|has\s*(the\s*)?school\s*received/i.test(t)) {
    const pay = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Pay School')!
    const sent = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'SENT_TO_INSTITUTION')!
    const accepted = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'PAYMENT_ACCEPTED')!
    return { intent: 'pending-application', evidence: 'reported-unverified', text: formatUpdate(pay, [
      'Submission through Pay School is not proof of institutional receipt.',
      `${sent.topic}: ${sent.description}`,
      `${accepted.topic}: ${accepted.description}`,
      'Confirm the final balance and receipt/reference with the bursary.',
    ]) }
  }
  if (/bvn|bank\s*verification|account\s*profile|bank\s*detail/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === (/(reset|attempt|limit)/i.test(t) ? 'Bank/account profile reset' : 'Bank verification and BVN errors'))!
    return { intent: 'bank-information', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/with\s+institution|with\s+nelfund/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'With Institution and With NELFUND')!
    return { intent: 'pending-application', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/2026\/2027|2026.*2027|session.*(not|hasnt|has not).*update|failed\s*submission/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === '2026/2027 academic-session updates')!
    return { intent: 'academic-session', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/upkeep/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Upkeep loan configuration')!
    return { intent: 'upkeep', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/deadline|31\s*december|december\s*31/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Application deadline')!
    return { intent: 'deadline', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/change.*email|registered\s*email|clientsupport@nelf/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Registered email change')!
    return { intent: 'email-already-used', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/free\s*money|repay|repayable|scholarship|loan responsibility/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Loan repayment responsibility')!
    return { intent: 'repayment', evidence: 'verified', text: formatUpdate(item) }
  }
  if (/beneficiar|publish.*name|names.*publish|privacy/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Beneficiary privacy')!
    return { intent: 'official-sources', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  if (/support\s*ticket|official.*ticket|ticket.*nelfund/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Official support tickets')!
    return { intent: 'contact-support', evidence: 'verified', text: formatUpdate(item) }
  }
  if (/reapply|re-apply|reapplication/i.test(t)) {
    const item = KNOWLEDGE_UPDATES.find((entry) => entry.topic === 'Reapplication')!
    return { intent: 'reapplication', evidence: 'reported-unverified', text: formatUpdate(item) }
  }
  return null
}

function formatUpdate(item: KnowledgeUpdate, extraActions: string[] = []): string {
  const certainty =
    item.verificationStatus === 'verified'
      ? 'Verification status: **verified official information**'
      : 'Verification status: **reported information, not independently verified**'
  return [
    `**${item.topic}**`,
    item.description,
    '',
    certainty,
    `- Original reported date: ${item.reportedDate}`,
    `- Source: ${item.source}`,
    `- Academic session: ${item.academicSession}`,
    `- Last checked: ${item.lastCheckedDate}`,
    `- Limitation: ${item.limitations}`,
    `- Recommended action: ${item.recommendedStudentAction}`,
    ...extraActions.map((action) => `- ${action}`),
  ].join('\n')
}
