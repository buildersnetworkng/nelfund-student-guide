import type { IntentResult, ConversationTurn } from './types'
import { classifyIntent as classifyIntentInner, isPurposeAsk } from './intentClassify'
import { earlyIntent173 } from './intentHourly173'
import { earlyIntent174 } from './intentHourly174'
import { earlyIntent175 } from './intentHourly175'
import { earlyIntent177 } from './intentHourly177'
import { earlyIntent178 } from './intentHourly178'
import { earlyIntent179 } from './intentHourly179'
import { earlyIntent180 } from './intentHourly180'
import { earlyIntent181 } from './intentHourly181'
import { earlyIntent182 } from './intentHourly182'
import { earlyIntent183 } from './intentHourly183'

/** Purpose / what-is. Must beat live-status and catch-all "why" routes. */
export const PURPOSE_RE =
  /what\s*(is|are)\s*(the\s+)?(purpose|aim|point|goal|meaning|reason)\s*(of\s+)?(this\s+)?(nelfund|loan|scheme)|what\s*is\s*(this\s+)?nelfund|what\s+does\s+(nelfund|it|this)\s+do|explain\s+(this\s+)?nelfund|help\s+(me\s+)?understand\s+(this\s+)?(nelfund|loan|scheme)|i\s+wan(t)?\s+(to\s+)?understand\s+(this\s+)?(nelfund|loan)|make\s+i\s+understand\s+.{0,24}nelfund|understand\s+(this\s+)?(nelfund|loan|scheme)|overview\s+of\s+nelfund|origin\s+of\s+nelfund|wetin\s*(be|mean)\s*(this\s+)?(nelfund|loan|scheme)|wetin\s+nelfund\s+(be|mean|dey\s+do|for)|nelfund\s+dey\s+do\s+wetin|about\s+(this\s+)?nelfund|tell\s*me\s*(about|everything|why).{0,40}(nelfund|this\s+loan|dis\s+loan)|why\s+(was|is|were|did|do|dem|they|una|we|fg|government)\s+.{0,48}(nelfund|nelfund|it|dis|this|loan|scheme)?.{0,24}(created|create|establish|established|started|start|begin|form|formed|set\s*up|make|made|bring|brought)|why\s+(dem|they|una|fg|government)\s+(take\s+)?(create|make|start|form|bring|introduce|set\s*up)\s+(nelfund|am|it|this\s+loan|dis\s+loan|the\s+loan)|why\s+(they|dem)\s+(created|formed|started|introduced)\s+(nelfund|this\s+loan)|why\s+nelfund\s+(was|is|dey|come|exist|existed)|why\s+(was|is)\s+nelfund|why\s+nelfund\b|purpose\s+(of\s+)?(nelfund|the\s+(student\s+)?loan)|reason\s+(for|dem|they|una)\s+.{0,24}(nelfund|this\s+loan|dis\s+loan)|mission\s+of\s+nelfund|nelfund\s+(purpose|mission|aim|objective|mean|meaning)|who\s+(created|established|started|signed|built|founded|form(ed)?|make|made|bring|brought)\s+nelfund|wetin\s+(make|cause|make\s+una)\s+(dem|them|una|government|fg)?\s*(create|start|bring)|how\s+come\s+.{0,28}(nelfund|dis\s+loan|this\s+loan)|na\s+why\s+.{0,24}(nelfund|dem\s+form|this\s+loan)|wetin\s+be\s+the\s+(purpose|reason)|why\s+dem\s+create\s+nelfund|why\s+una\s+create\s+nelfund|why\s+they\s+create\s+nelfund|why\s+fg\s+create\s+nelfund|why\s+government\s+create\s+nelfund|nelfund\s+dey\s+do|why\s+dem\s+bring\s+nelfund|why\s+they\s+form\s+nelfund|purpose\s+of\s+this\s+(student\s+)?loan|why\s+introduce\s+nelfund|wetin\s+be\s+the\s+aim|nelfund\s+dey\s+mean\s+wetin|explain\s+why\s+nelfund|why\s+they\s+form\s+this\s+loan|explain\s+this\s+student\s+loan|na\s+wetin\s+be\s+(dis|this)\s+(loan|scheme)|wetin\s+make\s+una\s+start|what\s+is\s+the\s+student\s+loan|why\s+they\s+introduce\s+nelfund|what\s+is\s+nelfund\s+meant\s+(for|to)|wetin\s+be\s+the\s+point\s+of\s+nelfund|why\s+nigeria\s+start\s+student\s+loan|wetin\s+una\s+create\s+nelfund\s+for|nelfund\s+stand\s+for\s+wetin|purpose\s+dem\s+create/i

export function liveOpenRe(): RegExp {
  return /is\s+(nelfund\s+)?(loan\s*)?(upkeep\s*)?(application\s*)?(still\s+|currently\s+)?(open|closed|dey\s+open)|is\s+(nelfund|it|portal|application|loan)\s+(still\s+)?(open|dey\s+open|closed)|loan\s+application\s+(still\s+|currently\s+)?(open|closed)|deadline|as\s+of\s+today|still\s+accept|can\s+i\s+still\s+apply|dem\s+still\s+dey\s+(collect|accept|open)|una\s+still\s+dey\s+(collect|open|accept)|nelfund\s+dey\s+(still\s+)?open|portal\s+(still\s+)?(dey\s+)?open|application\s+dey\s+open|closing\s+date|opening\s+date|open\s*status|loan\s*window|nelfund\s+(still\s+)?(open|closed)|application\s+(still\s+)?open|dem\s+don\s+close\s+(nelfund|am|portal)|una\s+don\s+close|when\s*(will|go)\s*(nelfund|the\s+portal|the\s+loan)\s*(open|start|begin|reopen)|nelfund\s+open\s+(now|today)|loan\s+(still\s+)?dey\s+(open|close)|as\s+of\s+now.{0,20}(open|close)|una\s+still\s+dey\s+(register|collect)|account\s*creation\s*(open|close)|dem\s*don\s*open\s*(loan|upkeep|nelfund)|upkeep\s*don\s*(open|start)|is\s+application\s+still\s+on|deadline\s*(abeg|pls|please)|loan\s*window\s*(still|stil)\s*(open|close)|fit\s*i\s*still\s*apply|una\s*don\s*open\s*(am|loan)|when\s*(dem|they)\s*(go|will)\s*(open|reopen)\s*(the\s*)?(loan|upkeep)|portal\s*still\s*dey\s*collect|una\s*still\s*dey\s*take\s*application|application\s*window\s*(open|close)|dem\s*still\s*dey\s*open|una\s*don\s*open\s*upkeep|is\s*the\s*loan\s*still\s*on|loan\s*application\s*open\s*as\s+of\s+today|dem\s*still\s*dey\s*accept|is\s*nelfund\s*still\s*taking\s*applications|have\s*they\s*closed\s*the\s*loan\s*window|loan\s*portal\s*still\s*open\s*now|una\s*still\s*dey\s*open\s*loan|dem\s*still\s*dey\s*take\s*new\s*student|is\s*the\s*portal\s*still\s*accepting|window\s*still\s*open\s*abeg|dem\s*don\s*close\s*application|is\s*it\s*still\s*open\s*to\s*apply|can\s*new\s*students\s*still\s*apply/i
}
/** Last user utterance only: never classify from concatenated history. */
export function lastUtterance(text: string): string {
  const q = (text || '').trim()
  if (!q) return ''
  const parts = q.split(/\n+/).map((s) => s.trim()).filter(Boolean)
  return parts[parts.length - 1] || q
}

export { isPurposeAsk }

function commonStudentIntent(text: string): IntentResult | null {
  const raw = lastUtterance(text)
  if (!raw) return null

  const hit = (
    intent: IntentResult['intent'],
    confidence: number,
    topics: string[],
    problem: string,
    isTroubleshooting = false,
  ): IntentResult => ({
    intent,
    confidence,
    topics,
    problem,
    stage: isTroubleshooting ? 'applying' : 'exploring',
    entities: [],
    isTroubleshooting,
  })

  if (/draft.{0,24}email|write.{0,24}(?:email|letter)|compose.{0,24}email/i.test(raw)) {
    return hit('email-draft', 0.94, ['email-draft'], 'Draft support email')
  }
  if (
    /\bmissing\s*(information|info|details?)\b|e\s*(?:dey|no)\s*(?:show|gree)\s*(?:missing|me)|no\s+information\s+found|student\s+record\s+not\s+found|information\s+on\s+my\s+portal|portal\s+showing\s+missing/i.test(
      raw,
    )
  ) {
    return hit('missing-information', 0.93, ['missing'], 'Missing information', true)
  }
  if (
    /\bjamb\b.{0,35}(invalid|reject|fail|not\s+(accept|work|verify)|wrong|problem|issue|verification)|invalid\s+jamb|(?:portal|form).{0,25}jamb|e\s+no\s+gree\s+verify|date\s+of\s+birth\s+(?:wrong|different)|name\s+is\s+different\s+on\s+jamb/i.test(
      raw,
    )
  ) {
    return hit('jamb-verification', 0.92, ['jamb'], 'JAMB verification', true)
  }
  if (/\bnin\b.{0,35}(mismatch|not\s+verifying|fail|reject|wrong|fix)/i.test(raw)) {
    return hit('nin-verification', 0.92, ['nin'], 'NIN verification', true)
  }
  if (/i\s*(got|was)\s*(rejected|declined)|application\s*(was\s*)?(rejected|declined)|rejected\s*by\s*nelfund/i.test(raw)) {
    return hit('rejected-application', 0.92, ['rejected'], 'Rejected application', true)
  }
  if (
    /my\s+school\s+(?:is\s+)?not\s+(?:showing|on|listed)|school\s*(?:no|not|never)\s*(?:dey|show|list)|not\s+on\s+(?:the\s+)?list/i.test(
      raw,
    )
  ) {
    return hit('school-not-found', 0.93, ['school-list'], 'School not listed', true)
  }
  if (/school\s*(?:data|record).{0,30}(?:not|no|never).{0,20}(upload|show|confirm)|has\s+my\s+school\s+uploaded|school\s+uploaded\s+to\s+nelfund|yabatech\s+data|school\s+has\s+not\s+confirmed/i.test(raw)) {
    return hit('institution-verification', 0.92, ['school-upload'], 'School record upload', true)
  }
  if (/data\s+no\s+upload|no\s+upload\s+yet|not\s+uploaded/i.test(raw)) {
    return hit('institution-verification', 0.92, ['school-upload'], 'School record upload', true)
  }
  if (
    /how\s+(?:do\s*i|to|i\s*go)\s*(?:apply|register)|(?:steps?|guide|walk)\s*(?:to|for)?\s*apply|i\s*wan(?:t)?\s*(?:to\s*)?apply|make\s+una\s+help\s+me|this\s+thing\s+frustrate|help\s+with\s+application|abeg\s+wetin\s+be\s+the\s+next\s+step|apply\s+for\s+my\s+brother/i.test(
      raw,
    )
  ) {
    return hit('how-to-apply', 0.92, ['how-to-apply'], 'How to apply')
  }
  if (
    /\bupkeep\b.{0,45}(?:what|wetin|how\s*much|amount|20k|money|pay|start|timing|successful|application|accommodation)|(?:how\s*much|is\s+upkeep\s+still|when\s+will\s+i\s+get|wetin\s+be).{0,30}\bupkeep\b|when\s+will\s+(?:i\s+get|money\s+enter)|dem\s+never\s+pay\s+me|need\s+money\s+for\s+accommodation/i.test(
      raw,
    )
  ) {
    return hit('upkeep', 0.92, ['upkeep'], 'Upkeep')
  }
  if (/application\s+successful\s+but\s+no\s+money|successful\s+application.{0,20}(?:no|never)\s*(?:money|pay)/i.test(raw)) {
    return hit('upkeep', 0.92, ['upkeep'], 'Application successful but no payment')
  }
  if (
    /(?:school|institutional|tuition)\s*fees?.{0,45}(?:upkeep|pay|amount|difference|help|about|institutional)|(?:does|do)\s+nelfund\s+pay\s+(?:school|tuition)\s*fees?|will\s+nelfund\s+pay\s+my\s+school\s+fees|how\s*much\s+is\s+institutional\s+charge|(?:i\s+need\s+help\s+with|about)\s+(?:my\s+)?fees?/i.test(
      raw,
    )
  ) {
    return hit('school-fees', 0.9, ['fees'], 'School fees')
  }
  if (/i\s+paid\s+(?:my\s+)?(?:school\s*)?fees?|refund\s+(?:my\s+)?(?:fee|money)|paid\s+(?:from|out\s+of)\s+(?:my\s+)?pocket/i.test(raw)) {
    return hit('refund', 0.9, ['refund'], 'Already paid fees', true)
  }
  if (/repay|repayment|after\s*nysc|finish(?:ed)?\s+nysc|gsi|global\s+standing\s+instruction/i.test(raw)) {
    return hit(/gsi/i.test(raw) ? 'gsi' : 'repayment', 0.92, ['repayment'], 'Repayment / GSI')
  }
  if (/ticket\s+(?:no|not)\s+(?:reply|respond|answer)|support\s+(?:not|no)\s+(?:reply|respond)|how\s+long\s+does\s+support/i.test(raw)) {
    return hit('contact-support', 0.92, ['contact'], 'Support contact')
  }
  if (/what\s+is\s+(?:the\s+)?official\s+email|official\s+(?:phone|number|hotline)/i.test(raw)) {
    return hit('contact-support', 0.92, ['contact'], 'Official contact')
  }
  if (/my\s+school\s+is\s+lasu.{0,30}contact|(?:contact|email|phone).{0,35}(?:school|nelfund|support)|who\s+(?:do\s*i|to)\s*contact|i\s+need\s+to\s+contact/i.test(raw)) {
    return hit('contact-lookup', 0.9, ['contact'], 'Contact lookup')
  }
  if (
    /latest|current\s+information|as\s+of\s+(?:today|now)|dem\s+don\s+(?:pause|open|close)|(?:application|loan|window|portal)\s*(?:is\s*)?(?:still\s*)?(?:open|closed)|abeg\s+open\s+the\s+portal|has\s+the\s+portal\s+opened|my\s+portal\s+showing\s+0|i\s+don't\s+have\s+bvn\s+yet/i.test(
      raw,
    )
  ) {
    return hit('current-information', 0.92, ['current'], 'Current information')
  }
  if (
    /official\s+portal\s+link|where\s+(?:do\s*i|to)\s*(?:login|log\s*in|sign\s*in)|(?:login|log\s*in|sign\s*in).{0,25}(?:portal|official)|portal\s+(?:stuck|problem)|account\s+(?:no|not)\s+open|cannot\s+create\s+account|page\s+(?:keeps|keep)\s+loading|blank\s+white\s+screen|captcha\s+not\s+working|stuck\s+on\s+(?:the\s+)?portal|account\s+suspended|^portal$/i.test(
      raw,
    )
  ) {
    return hit('portal-login', 0.92, ['login'], 'Portal login')
  }
  if (/(?:agent|whatsapp|telegram).{0,30}(?:otp|pay|fee)|(?:otp|bvn|nin).{0,30}(?:agent|whatsapp)|(?:pay|paid)\s+(?:an?\s*)?agent|is\s+(?:this|it)\s+a\s+scam|they\s+want\s+(?:my\s+)?otp/i.test(raw)) {
    return hit('scam-safety', 0.94, ['scam'], 'Scam / credential safety', true)
  }
  if (/deferred\s+(?:my\s+)?admission|repeating\s+(?:a\s+)?year|graduated\s+already|industrial\s+training|distance\s+learning/i.test(raw)) {
    return hit('eligibility', 0.92, ['eligibility'], 'Eligibility / study status')
  }
  if (
    /what\s+can\s+disqualify\s+me|(?:am\s+i|who\s+can|what\s+can\s+disqualify|can\s+.*students?|disqualify\s+me).{0,30}(?:eligible|apply|disqualify)|(?:nigerian\s+law\s+school|private|part[\s-]*time|sandwich|hnd|phd|msc|postgraduate|distance\s+learning|industrial\s+training|deferred|repeating|graduated\s+already|direct\s+entry).{0,35}(?:apply|eligible|student)/i.test(
      raw,
    )
  ) {
    return hit('eligibility', 0.92, ['eligibility'], 'Eligibility')
  }
  if (/bvn.{0,35}(?:not\s+(?:work|match|verify)|reject|wrong|no\s+get)|i\s+no\s+get\s+bvn|bank\s*(?:details?|account).{0,35}(?:reject|wrong|fail|changed)|changed\s+(?:my\s+)?bank\s+after\s+apply/i.test(raw)) {
    return hit('bank-information', 0.92, ['bank'], 'Bank / BVN information', true)
  }
  if (/how\s+did\s+nelfund\s+start|who\s+(?:created|founded|established|started)\s+nelfund|what\s+is\s+nelfund|wetin\s+be\s+nelfund/i.test(raw)) {
    return hit('what-is-nelfund', 0.94, ['what-is'], 'What is NELFUND')
  }
  if (
    /(?:pending|application|loan|status|nothing\s+has\s+changed|processing\s+for|submitted\s+but|own\s+still|since\s+last\s+year|try\s+several\s+times|on\s+hold|how\s+far|wetin\s+dey\s+happen|application\s+successful|i\s+don\s+try).{0,45}(?:pending|status|loan|application|changed|processing|response|loading|hold|months?|years?|times?|nothing|money|happen)/i.test(
      raw,
    )
  ) {
    return hit('pending-application', 0.92, ['pending-status'], 'Pending application', true)
  }
  if (
    /(?:school\s+list|school\s+not\s+on|not\s+on\s+the\s+list|wrong\s+school|wrong\s+institution|selected\s+wrong|unilag\s+not)/i.test(
      raw,
    )
  ) {
    return hit('school-not-found', 0.92, ['school-list'], 'School selection', true)
  }
  if (
    /(?:matric(?:ulation)?\s+(?:number|certificate)|admission\s+letter|birth\s+certificate|statement\s+of\s+result|documents?\s+(?:needed|required)|what\s+papers)/i.test(
      raw,
    )
  ) {
    return hit('documents-needed', 0.91, ['documents'], 'Documents needed')
  }
  if (/change\s+of\s+course|profile\s+update/i.test(raw)) {
    return hit('profile-update', 0.91, ['profile'], 'Profile update', true)
  }
  if (/deadline\s+for\s+(?:the\s+)?application|application\s+deadline/i.test(raw)) {
    return hit('deadline', 0.92, ['deadline'], 'Application deadline')
  }

  return null
}

export function classifyIntent(text: string, history?: ConversationTurn[]): IntentResult {
  if (/draft\s+(an?\s+)?email|write\s+(an?\s+)?email|compose\s+(an?\s+)?email/i.test(text || '')) {
    return {
      intent: 'email-draft',
      confidence: 0.94,
      topics: ['email-draft'],
      problem: 'Draft support email',
      stage: 'applying',
      entities: [],
      isTroubleshooting: false,
    }
  }
  const common = commonStudentIntent(text)
  if (common) return common
  const early183 = earlyIntent183(text)
  if (early183) return early183
  const early182 = earlyIntent182(text)
  if (early182) return early182
  const early181 = earlyIntent181(text)
  if (early181) return early181
  const early180 = earlyIntent180(text)
  if (early180) return early180
  const early179 = earlyIntent179(text)
  if (early179) return early179
  const early178 = earlyIntent178(text)
  if (early178) return early178
  const early177 = earlyIntent177(text)
  if (early177) return early177
  const early175 = earlyIntent175(text)
  if (early175) return early175
  const early174 = earlyIntent174(text)
  if (early174) return early174
  const early = earlyIntent173(text)
  if (early) return early
  return classifyIntentInner(text, history)
}
