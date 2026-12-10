#!/usr/bin/env node
/* eslint-env node */
/** Offline NELFUND agent regression: large matrix. Run: npx tsx scripts/offline-eval.mjs */
import { processUserTurn, createInitialSlots } from '../src/lib/ai/processTurn.ts'
import { runArchitectureTests } from '../src/lib/ai/agent/runArchitectureTests.ts'
import { classifyIntent } from '../src/lib/ai/intent.ts'
import { playbookAnswer } from '../src/lib/ai/playbook.ts'
import { answerQuestion } from '../src/lib/ai/answer.ts'
import statusHandler from '../api/knowledge/status.ts'
import { isInstitutionalLoanActionScreen, understandPortalText } from '../src/lib/ai/screenshotUnderstand.ts'
import { formatLatestAnnouncementReply, formatLiveStatusReply } from '../src/lib/ai/processTurnOpen.ts'
import { assessUrls } from '../src/lib/ai/urlSafety.ts'
import { calculateFeeDifference, hasAmbiguousFeeAmounts } from '../src/lib/ai/financialReasoning.ts'
import { normalizeTrust } from '../src/lib/ai/trust.ts'

const cases = [
  ['login', 'which website do I use to continue my application', /portal\.nelf\.gov\.ng/i],
  ['login-pidgin', 'Abeg which site I go use enter NELFUND', /portal\.nelf\.gov\.ng/i],
  ['login-direct', 'how do I login to nelfund', /portal\.nelf\.gov\.ng/i],
  ['missing', 'portal shows missing information', /Missing information|school/i],
  ['upload', 'how do I know if my school uploaded my data', /upload|school/i],
  ['school-list', 'my school is not on the list', /portal|nelf/i],
  ['forgot', 'I forgot my password', /Forgot password|portal|password/i],
  ['scam', 'whatsapp man say make I pay 5k for NELFUND', /Never pay|never share|Do not pay|Safety|agent/i],
  ['otp', 'agent ask for my OTP', /Do not|never|OTP|password|Safety/i],
  ['contact', 'How I go contact NELFUND', /esupport/i],
  ['email', 'what is the official email of NELFUND', /esupport|ticket|nelf\.gov|Support tickets/i],
  ['poly', 'can I apply if I am in a polytechnic', /polytechnic|tertiary|public|Eligibility/i],
  ['level-100', 'As an 100 level, can I apply for nelfund', /100-level|eligible|Eligibility|full-time|public|Matriculation/i],
  ['level-100b', 'as a 100 level student can i apply', /100-level|eligible|Eligibility|full-time|Matriculation/i],
  ['level-200', "Oh, I'm a 200 level student", /200-level|Matriculation|Eligibility|full-time/i],
  ['level-300', 'I am 300 level can I apply', /300-level|Matriculation|Eligibility/i],
  ['fresher', 'can I apply as a fresher', /100-level|newly|Matriculation|Eligibility/i],
  ['who-can', 'who can apply for nelfund', /Eligibility|citizen|public|Matriculation/i],
  ['open-status', 'Is NELFUND currently open?', /change by cycle|portal\.nelf|nelf\.gov/i],
  ['still-apply', 'can I still apply', /change by cycle|portal\.nelf|nelf\.gov/i],
  ['when-open', 'when will nelfund open', /change by cycle|portal\.nelf|nelf\.gov/i],
  ['understand', 'Help me understand nelfund', /NELFUND|Education Loan|interest-free|student loan/i],
  ['what-is', 'what is nelfund', /NELFUND|Education Loan|interest-free|loan/i],
  ['draft', 'Draft email LASU missing information', /Subject:|Dear|LASU|missing/i],
  ['how-long', 'how long does approval take', /portal|processing|official/i],
  ['disburse', 'when will money enter my account', /portal|nelf\.gov|official|school/i],
  ['docs', 'what documents do I need', /Matriculation|NIN|JAMB|BVN/i],
  ['matric', 'I do not have matric number yet', /matric|upload|school|ICT|Registry/i],
  ['pidgin-apply', 'Abeg how I go apply for NELFUND', /portal|apply|nelf/i],
  ['scam2', 'someone say pay 10k to process nelfund', /Never pay|agent|Safety|OTP|portal/i],
  ['crit-overview', 'How does this nelfund thing work', /institutional charges|upkeep|portal\.nelf\.gov\.ng/i],
  ['crit-gothrough', 'Ok give me a go through of the whole nelfund stuff', /institutional charges|upkeep|portal\.nelf\.gov\.ng/i],
  ['crit-chargers', 'What do u mean by institutional chargers', /school fees|paid \*\*to the school\*\*/i],
  ['crit-login', 'How do I log in?', /portal\.nelf\.gov\.ng/i],
  ['hourly171-vocational', 'Can part-time sandwich students apply?', /portal|public|vocational|part-time/i],
  ['hourly171-gsi', 'What is GSI will they debit my account now', /GSI|repay|portal/i],
  ['hourly171-parent', 'Can I apply for my child', /student|NIN|portal/i],
  ['hourly171-otp', 'Abeg send the OTP to the agent', /Never share OTP|OTP|WhatsApp|portal\.nelf/i],
  ['hourly172-already', 'I don already apply two times', /already|Loans|second|portal\.nelf/i],
  ['hourly172-private', 'Can private university students apply', /public|portal|official list/i],
  ['hourly172-session', 'Home say my institution session not open', /session|campus|portal/i],
  ['hourly172-status', 'How I go check my application status', /Login|Pending|Loans|portal/i],
  ['hourly172-docs-pidgin', 'Wetin I go carry go upload', /JAMB|NIN|BVN|portal/i],
  ['hourly172-interest-pidgin', 'Does e get interest', /interest-free|loan/i],
  ['hourly179-loan-vs', 'Is NELFUND a loan or a scholarship?', /loan|scholarship|interest-free/i],
  ['hourly179-school-pidgin', 'My school no dey the list', /shorter|public|portal\.nelf/i],
  ['hourly179-bvn', 'My BVN no match the bank', /BVN|bank|portal/i],
  ['hourly179-open-pidgin', 'Una still dey collect application?', /change by cycle|portal\.nelf|nelf\.gov/i],
  ['hourly181-caps', 'My JAMB CAPS no show admission', /CAPS|JAMB|portal/i],
  ['hourly181-pending', 'E still dey pending for weeks', /Pending|processing|portal/i],
  ['hourly181-dispute', 'The fee is wrong how I raise a dispute', /dispute|before Submit|portal/i],
  ['hourly181-site', 'Which site na official', /portal\.nelf\.gov\.ng|nelf\.gov\.ng/i],
  ['hourly181-gift', 'Na gift? Scholarship abi loan', /loan|scholarship|interest-free/i],
  ['latest-announcement', 'What is the latest NELFUND announcement?', /A portal link alone is \*\*not\*\* proof/i],
  ['latest-announcement-plain-language', "what's the latest NELFUND announcement", /A portal link alone is \*\*not\*\* proof/i],
  ['announced-opening-date', 'Has NELFUND announced the opening date?', /not verified|cannot confirm a recent announcement|portal\.nelf\.gov\.ng/i],
  ['opening-date-question', 'What are the NELFUND application opening dates?', /not verified|cannot confirm a recent announcement|portal\.nelf\.gov\.ng/i],
  ['general-application-status', 'What is the application status?', /not verified|portal\.nelf\.gov\.ng/i],
  ['personal-status-private', 'Can you check my application status?', /cannot access your private portal account|portal\.nelf\.gov\.ng/i],
  ['approved-status-private', 'Am I approved for the NELFUND loan?', /cannot access your private portal account|portal\.nelf\.gov\.ng/i],
  ['payment-date-unknown', 'When will my NELFUND payment arrive?', /cannot confirm.*payment date|portal\.nelf\.gov\.ng/i],
  ['payment-start-unknown', 'Have upkeep payments started this cycle?', /not verified|cannot confirm a recent announcement|portal\.nelf\.gov\.ng/i],
  ['reapply-current', 'Should I reapply for NELFUND?', /do not submit a duplicate|official support/i],
  ['cancel-pay-school-reapplication', 'Cancel Pay School for my reapplication.', /How to cancel a loan application/],
  ['pay-school-reapply', 'I clicked Pay School on reapplication does it credit school fees instantly', /not instantly credit|review|verify|☰ → Loans/i],
  ['pay-school-reapply-normal', 'Does Pay School during reapplication instantly credit my school?', /Pay School during reapplication|does \*\*not\*\* instantly credit/i],
  ['verified-but-unpaid', 'My school loan is Verified but I have not received money', /Verified ≠ disbursed|check the Upkeep row|campus bursary/i],
  ['pay-school-fee-dispute', 'Pay School shows the wrong fee; how do I raise a fee dispute before submit?', /Fee Disputes|Raise a dispute/i],
  ['upkeep-timing', 'Will my upkeep start dropping in October after I applied 2026/2027', /cannot verify a fixed start month|does not confirm a bank-credit date/i],
  ['jamb-wait-matric', 'Should I apply with JAMB number before school uploads matric', /wait for the school upload|Matriculation Number|campus NELFUND/i],
  ['missing-info-first', 'Portal shows Missing Information first time applicant what should I do', /first-time applicant|institution has not yet uploaded|registry/i],
]

let fail = 0
const fails = []

for (const [name, q, want] of cases) {
  try {
    const r = await processUserTurn({ userText: q, slots: createInitialSlots(null) })
    const a = r.messages.find((m) => m.role === 'assistant')?.text || ''
    if (!want.test(a)) {
      fail++
      fails.push(name)
      console.log('FAIL', name)
    } else console.log('PASS', name)
  } catch (e) {
    fail++
    fails.push(name + ':error')
    console.log('FAIL', name, e.message)
  }
}

const unreadableScreenshotTurn = await processUserTurn({
  userText: 'Please read this portal screenshot',
  ocrText: 'portal screenshot uploaded',
  imagePreview: 'data:image/png;base64,unreadable',
  slots: createInitialSlots(null),
})
const unreadableScreenshotAnswer =
  unreadableScreenshotTurn.messages.find((message) => message.role === 'assistant')?.text || ''
if (
  !/Screenshot could not be read reliably/.test(unreadableScreenshotAnswer) ||
  !/type the main portal wording/i.test(unreadableScreenshotAnswer)
) {
  fail++
  fails.push('unreadable-screenshot')
  console.log('FAIL unreadable-screenshot')
} else console.log('PASS unreadable-screenshot')

const paySchoolScreenshotTurn = await processUserTurn({
  userText: '',
  ocrText: 'Your school loan has been verified. Action Required. Pay School',
  slots: createInitialSlots(null),
})
const paySchoolScreenshotAnswer =
  paySchoolScreenshotTurn.messages.find((message) => message.role === 'assistant')?.text || ''
if (!/does \*\*not\*\* by itself confirm that money has reached your school or your account/.test(paySchoolScreenshotAnswer)) {
  fail++
  fails.push('pay-school-screenshot')
  console.log('FAIL pay-school-screenshot')
} else console.log('PASS pay-school-screenshot')

const emptyOrdinaryAnswer = answerQuestion('')
if (
  /Screenshot could not be read reliably/.test(emptyOrdinaryAnswer.answer) ||
  emptyOrdinaryAnswer.hasEvidence ||
  emptyOrdinaryAnswer.confidence > 0.45
) {
  fail++
  fails.push('empty-ordinary-answer-not-screenshot-evidence')
  console.log('FAIL empty-ordinary-answer-not-screenshot-evidence')
} else console.log('PASS empty-ordinary-answer-not-screenshot-evidence')

const genericPlaybookTurn = await processUserTurn({
  userText: 'How do I apply for NELFUND?',
  slots: createInitialSlots(null),
})
const genericPlaybookAnswer =
  genericPlaybookTurn.messages.find((message) => message.role === 'assistant')?.answer || null
if (
  !genericPlaybookAnswer ||
  genericPlaybookAnswer.hasEvidence ||
  genericPlaybookAnswer.confidence > 0.55 ||
  genericPlaybookAnswer.evidence.length !== 0 ||
  genericPlaybookAnswer.trust?.level !== 'fallback'
) {
  fail++
  fails.push('generic-playbook-no-fabricated-evidence')
  console.log('FAIL generic-playbook-no-fabricated-evidence')
} else console.log('PASS generic-playbook-no-fabricated-evidence')

const validEvidenceAnswer = answerQuestion('What is NELFUND?')
if (
  !validEvidenceAnswer.hasEvidence ||
  validEvidenceAnswer.evidence.length === 0 ||
  validEvidenceAnswer.trust?.level !== 'verified'
) {
  fail++
  fails.push('valid-official-evidence-retains-trust')
  console.log('FAIL valid-official-evidence-retains-trust')
} else console.log('PASS valid-official-evidence-retains-trust')

const missingEvidenceTrust = normalizeTrust({
  level: 'verified',
  hasEvidence: true,
  confidence: 0.9,
  insufficientReason: 'Missing evidence',
  evidenceIds: [],
})
if (
  missingEvidenceTrust.hasEvidence ||
  missingEvidenceTrust.level !== 'fallback' ||
  missingEvidenceTrust.confidence > 0.35
) {
  fail++
  fails.push('missing-evidence-cannot-be-verified')
  console.log('FAIL missing-evidence-cannot-be-verified')
} else console.log('PASS missing-evidence-cannot-be-verified')

const urlSecurityCases = [
  ['mixed-official-and-lookalike', 'Use portal.nelf.gov.ng and https://nelfund-portal.com/login', 'suspicious'],
  ['suffix-attack', 'https://portal.nelf.gov.ng.evil.example/login', 'suspicious'],
  ['userinfo', 'https://portal.nelf.gov.ng@evil.example/login', 'suspicious'],
  ['nonstandard-port', 'https://portal.nelf.gov.ng:8443/login', 'suspicious'],
  ['redirect', 'https://nelf.gov.ng/?redirect=https://evil.example/login', 'suspicious'],
  ['shortener', 'https://bit.ly/nelfund-help', 'shortened'],
  ['punycode', 'https://xn--nelfund-portal-7gb.com/login', 'suspicious'],
  ['malformed', 'https://[malformed', 'malformed'],
  ['official', 'https://portal.nelf.gov.ng/auth/login', 'official'],
]
for (const [name, text, expected] of urlSecurityCases) {
  const results = assessUrls(text)
  const result =
    name === 'mixed-official-and-lookalike'
      ? results.find((item) => item.status === 'suspicious')
      : results[0]
  if (
    result?.status !== expected ||
    (name === 'mixed-official-and-lookalike' &&
      !results.some((item) => item.status === 'official'))
  ) {
    fail++
    fails.push(`url-security-${name}`)
    console.log('FAIL', `url-security-${name}`)
  } else console.log('PASS', `url-security-${name}`)
}

const mixedUrlTurn = await processUserTurn({
  userText: 'Use portal.nelf.gov.ng and https://nelfund-portal.com/login',
  slots: createInitialSlots(null),
})
const mixedUrlAnswer =
  mixedUrlTurn.messages.find((message) => message.role === 'assistant')?.text || ''
if (!/not a verified NELFUND channel/i.test(mixedUrlAnswer) || !/nelfund-portal\.com/i.test(mixedUrlAnswer)) {
  fail++
  fails.push('mixed-url-warning-survives')
  console.log('FAIL mixed-url-warning-survives')
} else console.log('PASS mixed-url-warning-survives')

const shortfall = calculateFeeDifference(
  'My school fees are ₦275,000 and the confirmed applicable NELFUND amount is ₦270,000.',
)
const surplus = calculateFeeDifference(
  'School fees: NGN 270000. NELFUND amount: 275,000 naira. What is the difference?',
)
if (
  shortfall?.direction !== 'shortfall' ||
  shortfall.difference !== 5000 ||
  surplus?.direction !== 'surplus' ||
  surplus.difference !== 5000 ||
  !hasAmbiguousFeeAmounts('The fees are 275000 and 270000; what is the balance?')
) {
  fail++
  fails.push('financial-reasoning')
  console.log('FAIL financial-reasoning')
} else console.log('PASS financial-reasoning')

const feeTurn = await processUserTurn({
  userText:
    'My school fees are ₦275,000 and the confirmed applicable NELFUND amount is ₦270,000. What is my balance?',
  slots: createInitialSlots(null),
})
const feeAnswer = feeTurn.messages.find((message) => message.role === 'assistant')?.text || ''
if (
  !/₦5,000/.test(feeAnswer) ||
  !/potential shortfall/.test(feeAnswer) ||
  !/not confirmation of an entitlement, payment, or final balance/.test(feeAnswer)
) {
  fail++
  fails.push('fee-arithmetic-answer')
  console.log('FAIL fee-arithmetic-answer')
} else console.log('PASS fee-arithmetic-answer')

let r = await processUserTurn({ userText: 'portal shows missing information', slots: createInitialSlots(null) })
r = await processUserTurn({ userText: 'UNILAG', slots: r.slots, history: [] })
if (!/Lagos|UNILAG/i.test(r.messages.find((m) => m.role === 'assistant')?.text || '')) {
  fail++
  fails.push('multi-unilag')
  console.log('FAIL multi-unilag')
} else console.log('PASS multi-unilag')

r = await processUserTurn({ userText: 'can I apply for nelfund', slots: createInitialSlots(null) })
r = await processUserTurn({
  userText: "I'm a 200 level student",
  slots: r.slots,
  history: [
    { role: 'user', text: 'can I apply for nelfund', intent: 'eligibility' },
    { role: 'assistant', text: r.messages.find((m) => m.role === 'assistant')?.text || '' },
  ],
})
const a200 = r.messages.find((m) => m.role === 'assistant')?.text || ''
if (!/200-level|Matriculation|Eligibility|full-time/i.test(a200)) {
  fail++
  fails.push('followup-200')
  console.log('FAIL followup-200')
} else console.log('PASS followup-200')

r = await processUserTurn({ userText: 'How to apply', slots: createInitialSlots(null) })
const applyFirst = r.messages.find((m) => m.role === 'assistant')?.text || ''
r = await processUserTurn({
  userText: 'I meant for the loan and upkeep',
  slots: r.slots,
  history: [
    { role: 'user', text: 'How to apply', intent: 'how-to-apply' },
    { role: 'assistant', text: applyFirst },
  ],
})
const applyFollow = r.messages.find((m) => m.role === 'assistant')?.text || ''
if (!/upkeep|institutional charges|Request for Student Loan|portal\.nelf/i.test(applyFollow) || /welcome to NELFUND AI|I only help with NELFUND/i.test(applyFollow)) {
  fail++
  fails.push('crit-apply-upkeep-follow')
  console.log('FAIL crit-apply-upkeep-follow')
} else console.log('PASS crit-apply-upkeep-follow')

const intentCases = [
  ['As an 100 level, can I apply for nelfund', 'eligibility'],
  ["Oh, I'm a 200 level student", 'eligibility'],
  ['Is NELFUND currently open?', 'current-information'],
  ['can I still apply', 'current-information'],
  ['Help me understand nelfund', 'what-is-nelfund'],
  ['whatsapp man say make I pay 5k for NELFUND', 'scam-safety'],
  ['what is the official email of NELFUND', 'contact-support'],
  ['Draft email LASU missing information', 'email-draft'],
]
for (const [q, want] of intentCases) {
  const got = classifyIntent(q).intent
  if (got !== want) {
    fail++
    console.log('INTENT_FAIL', q, got)
  } else console.log('INTENT_PASS', want)
}

for (const [q, needle] of [
  ["I'm a 200 level student", /200-level/],
  ['100 level can i apply', /100-level/],
  ['who can apply', /any level|year of study/i],
]) {
  const ans = playbookAnswer('eligibility', { userText: q, turnIndex: 0 }) || ''
  if (!needle.test(ans) || !/Matriculation number/i.test(ans)) {
    fail++
    console.log('PLAYBOOK_FAIL', q)
  } else console.log('PLAYBOOK_PASS', q.slice(0, 40))
}

const arch = runArchitectureTests()
console.log('arch', arch.passed + '/' + arch.total)
fail += arch.failed || 0

const mixedSignalScreens = [
  'School Loan History\nPending status.\n\nEmail verification\nVerified.\n\nProfile action\nAction Required: update your profile.',
  'Invalid JAMB registration number.\n\nYour school loan has been verified. Action Required. Pay School.',
  'School Loan History\nPending status.\n\nEmail verification\nVerified.\n\nFee Disputes\nAction Required. Pay School.',
]
for (const [index, ocrText] of mixedSignalScreens.entries()) {
  const screen = understandPortalText(ocrText)
  const turn = await processUserTurn({ userText: '', ocrText, slots: createInitialSlots(null) })
  const answer = turn.messages.find((message) => message.role === 'assistant')?.text || ''
  if (
    isInstitutionalLoanActionScreen(ocrText) ||
    screen?.kind === 'dashboard-after-apply' ||
    /Verified does not mean paid|school loan has been verified/i.test(answer)
  ) {
    fail++
    fails.push(`mixed-signal-loan-screen-${index + 1}`)
    console.log('FAIL', `mixed-signal-loan-screen-${index + 1}`)
  } else console.log('PASS', `mixed-signal-loan-screen-${index + 1}`)
}

const knowledgeUpdateQuestions = [
  ['with-institution', 'My portal says With Institution. What does that mean?', /With Institution and With NELFUND/i],
  ['fee-dispute', 'What should I do if I have a fee dispute?', /Fee Disputes|Fee disputes/i],
  ['fee-difference', 'Why is my school fee amount different?', /institution.*specific|fee schedule|different/i],
  ['pay-school-received', 'Does Pay School mean my school has received the money?', /not proof|not by itself|receipt/i],
  ['sent-to-institution', 'What happens after SENT_TO_INSTITUTION?', /does not by itself|institution|recheck/i],
  ['payment-accepted', 'What does PAYMENT_ACCEPTED mean?', /accept|clearing|bursary/i],
  ['bvn-failed', 'My BVN verification failed. What should I do?', /do not share|bank|BVN/i],
  ['session-update', 'My school has not updated the 2026/2027 session.', /2026\/2027|session|ICT|registry/i],
  ['apply-upkeep', 'How do I apply for upkeep?', /Upkeep|institutional fees|do not|guarantee/i],
  ['reset-bank', 'Can I reset my bank details?', /two-attempt|attempt|official portal|reset/i],
  ['change-email', 'How can I change my registered email?', /clientsupport@nelf.gov.ng|Forgot Password|duplicate/i],
  ['free-money', 'Is NELFUND free money?', /loan|not free money|repay/i],
  ['beneficiary-list', 'Will NELFUND publish beneficiary names?', /privacy|do not expose|do not fabricate|beneficiary/i],
]
for (const [name, question, want] of knowledgeUpdateQuestions) {
  const turn = await processUserTurn({ userText: question, slots: createInitialSlots(null) })
  const answer = turn.messages.find((message) => message.role === 'assistant')?.text || ''
  if (!want.test(answer) || /[\uFFFD]/.test(answer)) {
    fail++
    fails.push(`knowledge-update-${name}`)
    console.log('FAIL', `knowledge-update-${name}`)
  } else console.log('PASS', `knowledge-update-${name}`)
}

const positiveInstitutionalOcr = 'Institutional Loans\nSchool Loan\nStatus: Verified\nAction Required\nPay School'
const positiveInstitutionalTurn = await processUserTurn({
  userText: '',
  ocrText: positiveInstitutionalOcr,
  slots: createInitialSlots(null),
})
const positiveInstitutionalAnswer =
  positiveInstitutionalTurn.messages.find((message) => message.role === 'assistant')?.text || ''
if (
  !isInstitutionalLoanActionScreen(positiveInstitutionalOcr) ||
  !/Verified|not paid|Action Required|Pay School/i.test(positiveInstitutionalAnswer)
) {
  fail++
  fails.push('positive-institutional-loan-ocr')
  console.log('FAIL positive-institutional-loan-ocr')
} else console.log('PASS positive-institutional-loan-ocr')

const institutionalLoanNegativeCases = [
  'Institutional Loan\nStatus: Pending\nPay School',
  'Institutional Loan\nStatus: Rejected\nEmail Verified',
  'Institutional Loan\nStatus: Declined',
  'Email Verified\nProfile Verified\nJAMB Verified',
  'Student Verified\nGeneric school fee information',
  'Institutional Loan\nNot Verified\nAction Required',
  'Institutional Loan\nStatus: Verified\nRejected',
]
for (const [index, ocrText] of institutionalLoanNegativeCases.entries()) {
  if (isInstitutionalLoanActionScreen(ocrText)) {
    fail++
    fails.push(`institutional-loan-negative-${index + 1}`)
    console.log('FAIL', `institutional-loan-negative-${index + 1}`)
  } else console.log('PASS', `institutional-loan-negative-${index + 1}`)
}

const statusResponse = {
  statusCode: 0,
  body: null,
  status(code) {
    this.statusCode = code
    return this
  },
  json(body) {
    this.body = body
    return this
  },
}
await statusHandler({ method: 'GET', query: {} }, statusResponse)
if (
  statusResponse.statusCode !== 200 ||
  statusResponse.body.status !== 'confirm_on_portal' ||
  statusResponse.body.verified !== false ||
  !/not a substitute for what the portal shows today/i.test(statusResponse.body.window_note)
) {
  fail++
  fails.push('status-api-does-not-assert-live-window')
  console.log('FAIL status-api-does-not-assert-live-window')
} else console.log('PASS status-api-does-not-assert-live-window')

const formattedStatusReply = formatLiveStatusReply(statusResponse.body)
if (
  /Guide status: \*\*(open|closed)\*\*/i.test(formattedStatusReply) ||
  !/Status: \*\*confirm on portal\*\*/i.test(formattedStatusReply)
) {
  fail++
  fails.push('status-reply-does-not-assert-unverified-window')
  console.log('FAIL status-reply-does-not-assert-unverified-window')
} else console.log('PASS status-reply-does-not-assert-unverified-window')

if (
  !/cannot verify/i.test(formatLatestAnnouncementReply()) ||
  !/will not invent/i.test(formatLatestAnnouncementReply())
) {
  fail++
  fails.push('latest-announcement-formatter-is-cautious')
  console.log('FAIL latest-announcement-formatter-is-cautious')
} else console.log('PASS latest-announcement-formatter-is-cautious')

console.log(fail === 0 ? 'ALL_PASS' : 'TOTAL_FAILS ' + fail)
if (fails.length) console.log('failed:', fails.join(', '))
process.exit(fail === 0 ? 0 : 1)
