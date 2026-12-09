# NELFUND Student Guide - Final Engineering Report

## Project identification

- Repository: BuildersNetworkNG/nelfund-student-guide
- Production URL: https://nelfund-student-guide.vercel.app/
- Initial inspection branch: `preview/nelfund-hardening-2026`
- Initial inspection commit: `19c121b1abe9cee520d538589c52068938232858`
- Original approved baseline: `9ad0a1e6e602fad1847f4d5fba460d7cab7a685c`
- Final implementation commit: `e22cef7b7946cb76920d7ebba53e294722542e75`
- Rewritten implementation commit: `ed210ad`
- Rewritten final preview commit: `0ff7326`
- Reported final branch commit: `a479f73`
- Routing fix commit: `b8fb86b0bb21310332fbdaa905a924048a73182c`

## Work recovery

- The repository already contained three preview commits and an uncommitted popup/cleanup diff.
- Existing preview work was preserved rather than discarded.
- A backup branch `backup/user-ai-hardening-2026-11-22` at `5429af6` was present.
- Three recovery stashes were present:
  - `stash@{0}` offline evaluation updates
  - `stash@{1}` October/November knowledge work
  - `stash@{2}` staged pre-verification work
- The saved patches were inspected for valuable work; the existing committed preview work and relevant tests were retained.

## Grok patch integrity

- Expected commit `62cb08a9cfc74c5e591293ab0df6a7cedfcfd1b1` is not present in the local or remote object database.
- No `full-against-9ad0a1e6.diff`, `ENGINEERING-REPORT.md`, or `COMMIT.txt` patch artifact was found in the repository or workspace.
- Therefore the expected patch size and SHA-256 could not be verified, and no older or substitute patch was silently applied.
- The required improvements were reconstructed from the existing repository, available preview work, tests, and the supplied handover requirements.

## Files modified for this completion

- `src/lib/ai/screenshotUnderstand.ts`
- `src/lib/ai/processTurn.ts`
- `src/lib/ai/playbook.ts`
- `src/lib/ai/knowledgeUpdates.ts`
- `scripts/offline-eval.mjs`

## OCR hardening

- Institutional-loan OCR now requires explicit institutional-loan or school-loan evidence plus Verified/Action Required/Pay School context.
- Negative states take priority, including Pending, Rejected, Declined, Not Verified, Unverified, Invalid, Failed, Expired, Cancelled and Canceled.
- Email verification, JAMB verification, profile verification and generic student-verification wording do not independently activate the institutional-loan journey.
- Mixed-signal OCR is conservatively treated as not a verified institutional-loan action screen.
- Positive institutional-loan OCR remains routed to a verified-path response that clearly says verification is not proof of payment or disbursement.

## Knowledge-base updates

A structured knowledge-update module now carries:

- Topic
- Description
- Original reported date
- Source
- Verification status
- Academic session
- Last-checked date
- Limitations
- Recommended student action

The module covers fee disputes, Pay School, SENT_TO_INSTITUTION, PAYMENT_ACCEPTED, BVN/bank errors, institutional fee schedules, With Institution/With NELFUND statuses, reapplication, official support tickets, the 2026/2027 session, upkeep, bank profile reset, deadlines, registered email changes, repayment responsibility and beneficiary privacy.

Where handover claims could not be independently confirmed, they are labeled `reported-unverified` and uncertainty is stated. The guide does not guarantee payment, publish beneficiary lists, invent interest/deadline policy or request sensitive credentials.

## Source verification statuses

- Official support-ticket, repayment and general loan-policy entries remain verified or use verified official channels.
- October 17 and November 10 handover claims are preserved as reported guidance where no independent source verification was supplied.
- Reported N20,000 upkeep, December 31 deadline, two-attempt reset limit and the email-change process are not presented as guaranteed current policy.
- Official sources remain https://nelf.gov.ng/, https://portal.nelf.gov.ng/ and https://nelfund.esupport.ng/.

## Security and privacy review

- OTP, password, BVN, NIN and PIN sharing remain prohibited.
- No raw screenshots or sensitive personal information are persisted by the change.
- The existing unofficial-platform identity and official-host safeguards remain intact.
- No production environment variables or deployment settings were changed.

## Additional validation and deployed functionality

- Live browser testing confirmed that the deployed `/ask` interface accepts text and returns meaningful answers.
- The Pay School journey correctly states that submission is not proof the school received money and distinguishes `SENT_TO_INSTITUTION` from `PAYMENT_ACCEPTED`.
- A deployed-browser rendering defect for underscore status codes was identified and fixed by preventing internal underscores such as `SENT_TO_INSTITUTION` from being parsed as italic markdown.
- Expanded offline regression cases now cover Pending, Rejected, Declined, Not Verified, Email Verified, Student Verified, JAMB Verified and conflicting institutional-loan OCR.

## Tests executed

### Offline AI suite

`npm.cmd run test:ai:offline`

- Result: `ALL_PASS`
- Included institutional-loan positive/negative OCR cases, realistic October/November knowledge questions and existing AI routing architecture tests.

### Production build

`npm.cmd run build`

- Result: passed.
- Vite transformed 236 modules and generated the production bundle.
- One existing bundle-size warning remains for the main 673 KB JavaScript chunk.

### Type check

`npx.cmd tsc --noEmit`

- Result: failed on pre-existing repository-wide type mismatches across components and AI modules.
- No type-check failure was introduced in `knowledgeUpdates.ts`.

### Lint

`npm.cmd run lint`

- Result: failed on 43 pre-existing ESLint errors and 2 warnings across the existing repository.
- The lint output includes unused variables, explicit-any usage and other existing repository issues.

### Perfection suite

`npm.cmd run test:perfection`

- Result: 164 passed / 252 total; 88 existing cases failed.
- These failures are concentrated in broader intent expectations and OCR fixtures outside the focused knowledge/OCR implementation, and are not represented as passing validation.
- Latest rerun reproduced the same 164/252 result; no new failure was isolated to `knowledgeUpdates.ts`, the OCR hardening change, or the offline knowledge tests.
- Original-baseline comparison was executed in a detached worktree at `9ad0a1e6e602fad1847f4d5fba460d7cab7a685c`.
- Baseline lint was 49 errors and 3 warnings; current lint is 43 errors and 2 warnings, so the remaining lint debt is pre-existing and the cleanup improved the count.
- Baseline perfection was 164/252 with the same 88 named failures; current remains 164/252, confirming no change to that suite result.
- Baseline offline suite passed; it did not contain the newer hardening/OCT-NOV regressions now covered by the current suite.

### Current focused validation conclusion

- The 88 perfection failures do not indicate that the latest implementation introduced a new runtime defect; they are existing broad intent/OCR expectation mismatches across legacy route modules.
- No lint or type-check failure was caused by `knowledgeUpdates.ts`, `processTurn.ts`, `playbook.ts`, or `screenshotUnderstand.ts`.
- Repository-wide lint remains 43 errors and 2 warnings.
- Repository-wide TypeScript checking remains blocked by extensive pre-existing model/view mismatches and missing exported types across components and AI modules.

## Preview deployment

- Vercel authentication succeeded for account `buildersnetworkng`.
- Project `nelfund-student-guide` is linked under scope `buildersnetworkng1`.
- An explicit Vercel Preview deployment completed with `environment: preview`.
- Final Preview URL: https://nelfund-student-guide-1fs9gvump-buildersnetworkng1.vercel.app
- Final deployment ID: `dpl_CH5CzTqf8A12iwGRNmPu67f9jFDM`
- Inspector: https://vercel.com/buildersnetworkng1/nelfund-student-guide/CH5CzTqf8A12iwGRNmPu67f9jFDM
- HTTP verification returned `200 OK` for `/` and `/ask`.
- Browser verification loaded the homepage and `/ask` interface.
- Live browser Ask submission passed for Pay School, fee disputes, BVN verification failure, and beneficiary privacy.
- The Pay School response showed `SENT_TO_INSTITUTION` and `PAYMENT_ACCEPTED` literally and clearly labeled handover guidance as reported/unverified.
- The fee-dispute response labeled the ₦190,000–₦195,000 adjustment as an example, not universal.
- The BVN response warned not to share credentials and did not claim every failure was an outage.
- The beneficiary-privacy response stated that the guide does not expose or fabricate beneficiary lists.
- The preview retained its independent-guide identity and official-source safeguards.
- Browser runtime showed aborted analytics requests and a `.well-known/vercel/jwe` request; these did not return application crashes.

## Remaining limitations

- The Grok patch and its reports were unavailable.
- October/November claims without supplied authoritative source documents remain reported-unverified.
- Live application windows, payment timing and school/session updates require portal or official institutional verification.
- Repository-wide lint and type-check debt predates this focused change.
- The perfection suite retains existing failures.

## GitHub preview branch

- Repository: `BuildersNetworkNG/nelfund-student-guide`
- Branch: `preview/nelfund-hardening-2026`
- Push initially reached the remote but was rejected by GitHub private-email protection.
- Preview commits were rewritten to GitHub noreply identity `buildersnetworkng@users.noreply.github.com`; repository content was not changed.
- The rewritten branch was force-pushed with lease to `preview/nelfund-hardening-2026`.

## Rollback instructions

Before merging or additional deployment:

1. Preserve the current branch commit.
2. Roll back this commit with `git revert <commit-sha>`.
3. If necessary, reset only the dedicated preview branch to the original baseline `9ad0a1e6e602fad1847f4d5fba460d7cab7a685c`.
4. Never use a rollback operation against `main` or production.

## Production safety confirmation

- `main` was not modified.
- No commit was pushed to `main`.
- No merge into `main` occurred.
- No production deployment or promotion occurred.
- No production alias or production environment configuration was changed.
