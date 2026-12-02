# Session Handover

## Current Release Status

- v2.0 submitted to the Chrome Web Store on 2026-05-22 and accepted by Google.
- v3.0 submitted to the Chrome Web Store on 2026-06-02 and approved by Google on 2026-06-04.
- v4.0.0 is published on the Chrome Web Store. The approved store package matches `main` at `482ccc9`.
- v4.0.1 is the focused Gemini setup maintenance update. The upload package is `job-application-assistant-v4.0.1.zip`, with manifest `4.0.1`.
- v4.5 is the next planned release cycle. Scope is stability, security, and code-quality improvements. See ROADMAP.md for the planned v4.5 work items.

## Next Action Gate

Status:
- [DONE] v1.0 approved and live on the Chrome Web Store (confirmed 2026-05-22).
- [DONE] v2.0 release checklist completed (2026-05-22) - manifest bumped to 2.0.0, all smoke tests passed, privacy policy verified live.
- [DONE] User completed two manual steps before submitting v2.0 (confirmed 2026-05-22):
  1. Updated Chrome Web Store screenshots to show Saved Jobs and Fit Analysis.
  2. Pasted updated overview copy into the Chrome Web Store developer dashboard.
- [DONE] v2.0 submitted to the Chrome Web Store (2026-05-22).
- [DONE] v2.0 accepted by Google.
- [DONE] v3.0 release scope confirmed for smoke testing.
- [DONE] `manifest.json` bumped to `3.0.0`.
- [DONE] User confirmed full v3 smoke testing passed (2026-06-02).
- [DONE] v3 submission zip created and inspected locally (2026-06-02).
- [DONE] Chrome Web Store listing/privacy fields updated and v3.0 submitted for review (2026-06-02).
- [DONE] v3.0 approved by Google (2026-06-04).
- [DONE] v4.0 release checklist created.
- [DONE] Tab-scoped job sessions and draft restore implemented for v4.0 development (2026-06-04). User tested locally and confirmed it seems to work well before commit/push.
- [DONE] Job Chat profile proposal Apply pipeline completed for v4.0 development (2026-06-06):
  - Guarded Apply for skills add, summary update, certifications add, experience add
  - One-step Undo with fingerprint guard and session snapshot backup
  - Stale markers for generated outputs after profile change
  - 5 Node unit tests + 11 Playwright smoke tests via npm scripts
  - Update/remove actions remain blocked; personalInfo/education/projects/customSections not yet enabled
  - Full deferred scope and hard rules documented in ROADMAP.md — see "Deferred Profile Apply Scope / Future Work"
  - Packaging safety still gated — see RELEASE_V4_CHECKLIST.md for exclusion list
- [DONE] npm test scripts added (test:unit, test:smoke, test:smoke:headed, test)
- [DONE] User confirmed final v4.0 release scope (2026-06-09).
- [DONE] `manifest.json` version bump to `4.0.0`.
- [DONE] Pre-release audit completed (`AUDIT_V4_PRE_RELEASE.md` on `audit/v4-pre-release-readonly`).
- [DONE] Safe release blockers fixed: A-01 manifest bump, A-02 reviseDraft hallucination loophole, A-03 Refine abort signal (`fix/v4-safe-release-blockers`, commit `6d4bf82`).
- [DONE] ATS grounding guardrails: `ATS_GROUNDING_RULE`, UI disclosure note (`fix/v4-ats-grounding-guardrails`, commit `0c11d10`).
- [DONE] Both fix branches merged to main. All 41 unit tests pass.
- [DONE] v4.0 submission zip created (`job-application-assistant-v4.0.0.zip`, 298 KB, runtime files only, 2026-06-09).
- [DONE] v4.0 submitted to the Chrome Web Store (2026-06-09).
- [DONE] v4.0.0 approved and published by Google.
- [DONE] v4.0.1 Gemini setup fix implemented and locally verified.
- [DONE] v4.0.1 package created and inspected locally.
- [WAITING] v4.0.1 uploaded and submitted to the Chrome Web Store.
- [WAITING] v4.5 release scope confirmed by user.

Next planned work: v4.5 stability and security pass. See ROADMAP.md for the 6 planned v4.5 items. Do not begin v4.5 work until the user confirms scope.

## v3 Features Added Since v2.0

Most items in this section are complete on `main` as of 2026-06-01. The AI-only Fit Check revision is committed and included in the v3 submission zip. Kept here for implementation reference and guardrail notes.

- Application Email Assistant added on `main` (2026-05-26):
  - New "Prepare application email" button in the Export PDF card — enabled whenever a job description is loaded, no generated resume/cover letter required.
  - Clicking opens a full-screen overlay (same slide-in pattern as Settings/History/Jobs/Autofill Review) with a complete review panel — the user must review before any action is taken, nothing is sent automatically.
  - `modules/emailDrafting.js` (new): `prepareApplicationEmail(jobData, profile, settings, options?, signal?)` — builds system/user prompts, calls `callAI()`, follows existing drafting.js patterns. Includes `EMAIL_HALLUCINATION_GUARD` blocking invention of salary, availability, work authorization, certifications, language ability. `doNotClaimNotes` surfaced via `profileToPromptText`. JSON schema embedded in system prompt.
  - AI classifies the posting into two paths: Path A (special application instructions detected — apply by email, reference/competition numbers, screening questions, salary expectations, availability, subject line format, deadlines) or Path B (no special instructions — clean generic professional email). Context banner in overlay reflects which path was taken.
  - Returned JSON schema: `hasSpecialInstructions`, `applicationMethod`, `recipientEmail`, `subject`, `emailBody`, `detectedInstructionsSummary`, `requiredItems`, `screeningQuestions` (with `suggestedAnswer`, `needsUserConfirmation`, `reason`), `attachmentsReminder`, `warnings`, `mailtoRecommended`.
  - Normalization in `dashboard.js` (`normalizeEmailResult`): coerces all fields to correct types, validates `recipientEmail` contains `@`, normalizes `applicationMethod` to `email|website|unknown`, builds and length-checks `mailtoUrl` (≤ 2000 encoded chars), sets `mailtoRecommended: false` if URL too long / no email / method not email.
  - Mock mode (`modules/mock.js` — `generateMockApplicationEmail`): detects special-instruction keywords in description (`email`, `reference`, `competition number`, `screening`, `salary`, `availability`, `subject line`) — returns special-instructions mock or generic mock accordingly.
  - Manual instruction override textarea: always visible at the top of the overlay; user can paste missed instructions before/after generation; content sent as `extraInstructions` in user prompt, labeled authoritative.
  - Pre-send checklist replaces bare action area: 5 checkboxes (confirm recipient, confirm screening answers, attach resume, attach cover letter, confirm reference number). Amber-tinted callout: "Files are not attached automatically when opening your email app." Open email app button sits below the checklist.
  - `mailto:` link: only shown when `applicationMethod === 'email'` AND `recipientEmail` found AND encoded URL ≤ 2000 chars. If body too long, link hidden and fallback message shown instead.
  - Missing resume/cover letter notice shown in overlay if either document has not been generated yet.
  - Abort controller (`currentEmailController`) cancels in-flight AI if user closes overlay or clicks Regenerate.
  - `refreshExportButtons()` updated to enable/disable the email button based on `state.jobData.description`.
  - **Do not send email automatically. Do not invent user facts. Do not attempt file attachments through mailto.**



- Direct PDF Download was removed/deferred for store-safety before v3 packaging.
- The print-dialog Save as PDF function remains the supported export path.
- Print export now sets the print-window document title from the configured filename pattern, so Chrome Save as PDF can suggest the user's preferred filename.
- Fit Check is now AI-only:
  - The local keyword-overlap scorer, search-results detector, best-profile ranking, and automatic Fit Check setting were removed. Everyday words made the local score misleading.
  - Scanning prepares optional AI Fit Check context but does not spend tokens automatically.
  - After scanned AI job-detail suggestions, the review dialog offers Cancel, Apply, and Apply + Fit Check.
  - The scanned-details confirmation modal highlights Job Title and Employer in a dedicated review panel so users can verify the fields before applying them.
  - A separate Run AI Fit Check button remains available after a successful scan.
  - Context-menu scans prepare the same optional action without running AI.
  - The on-page AI Fit Check card keeps temporary multi-profile selection, cached card-facing results by profile, explicit run/retry actions, and Job Chat access.
  - AI Fit Check uses `analyzeFit()` in `dashboard.js`, caps job text at 4000 chars, passes `sourceResumeText` as an empty string, uses `transferable` inference mode, and does not write `activeProfileId`.
  - AI Fit Check payload to `content.js` stays whitelisted so `suggestedAngle`, provider settings, API keys, raw profile data, and job text do not reach the content script.
- Job Discussion Chat follow-ups completed on `main` (2026-05-30):
  - Dashboard Job Chat entry points are gated until job context exists.
  - Job Chat history clears when the job context changes.
  - The Fit Check card includes a "Discuss this job" button that opens Job Chat when the dashboard side panel is alive; closed-side-panel routing is deferred.
  - Assistant Job Chat replies can be sent to Resume Refine or Cover Letter Refine as positioning/emphasis guidance only.
  - Chat-to-Refine actions prefill the existing Refine textarea only; they do not auto-apply changes or generate automatically.
  - Native multi-turn provider messages, optional chat history persistence, closed-side-panel routing, and structured JSON action suggestions remain deferred.

## v4 Development Work (Complete)

- Tab-scoped Job Sessions and Draft Restore completed locally on 2026-06-04:
  - Side panel launches include `sourceTabId`, allowing each dashboard instance to bind to the browser tab that opened it.
  - Active scanned-job session data moved from global session keys to `jobSessionsByTab[tabId]`.
  - Generated draft restore data moved from global `savedDraft` to `savedDraftsByTab[tabId]`.
  - Dashboard storage-change handling ignores session changes for other tab IDs.
  - Scanning a different job in the same tab clears only that tab's stale generated draft restore data.
  - Context-menu scans, Saved Jobs load/generate, History regenerate, full-page handoff, and Clear now route through the current tab workspace rather than global session state.
  - Saved Jobs remains a global library; only the active dashboard workspace is tab-scoped.
  - User manually tested and confirmed the fix seems to work well before commit/push.

## Completed Since v1.0 Submission

- [DONE] Saved Jobs workflow merged.
- [DONE] Fit Analysis merged.
- [DONE] Privacy/storage readiness merged.
- [DONE] Safe URL opening merged.
- [DONE] Clear session cleanup merged.
- [DONE] Storage quota guards merged.
- [DONE] `ROADMAP.md` and `RELEASE_V2_CHECKLIST.md` updated.
- [DONE] AI job info suggestions (job title/employer extraction via AI suggest fields) - `feature/ai-job-info-extraction`.
- [DONE] Fit score `/100` reference added to saved job cards (`jobs/jobs.js`, `jobs/jobs.css`).
- [DONE] Fit score label bug fixed - label now always derived from numeric score, not trusted from AI response (`modules/fitAnalysis.js`).
- [DONE] Fit Analysis scoring prompt overhauled - added 0-100 rubric with anchor points, replaced over-strict "do not infer" rule with transferable skills recognition.
- [DONE] Per-profile Fit Analysis inference mode toggle (Transferable / Exact) - stored in profile metadata, visible and switchable in Manage Profiles, explanation text added (`settings/settings.html`, `settings/settings.js`, `settings/settings.css`, `dashboard/dashboard.js`, `modules/fitAnalysis.js`).
- [DONE] Section-level locking for My Profile AI import (V1, section-blocking only) - users can lock any of 7 profile sections to prevent AI analyser import from overwriting them. Lock state stored in `profile.metadata.lockedSections`. Side-effect fix: `saveProfileData()`, `clearProfile()`, and profile switch/add paths now preserve full `profile.metadata`. (`modules/schema.js`, `settings/settings.html`, `settings/settings.css`, `settings/settings.js`)
- [DONE] Lock button UX polish - label updated to "Locked from AI import"; `syncLockToggles()` updates `title` attribute dynamically. (`settings/settings.js`)
- [DONE] Education dates fix - `normalizeResumeDraft()` was silently dropping education dates when AI returned `year`/`graduationYear` keys. Added `normalizeEducationDraft()` helper with full fallback chain. (`dashboard/dashboard.js`)
- [DONE] Cover letter export — last-paragraph spacing and styling fixes across all four templates (2026-05-26):
  - `8639d41` - `fix: cover letter closing block spacing and styling across all templates`
  - Root cause: `<p>` tags had browser-default `margin-top: 1em` not reset, causing additive margin stacking in Chrome's PDF renderer. Sidebar additionally had `gap: 20pt` on `.main-content` compounding the closing block's `margin-top`. Fixed by resetting `<p>` margins, zeroing last-paragraph bottom margin, calibrating closing block margins per template, and removing compact's `<strong>` wrapper from closing text.
- [DONE] AI-generated resume `headline` field (2026-05-26):
  - `90a9b87` - `feat: generate tailored resume headline per application`
  - `8ffc342` - `fix: pass headline through normalizeResumeDraft`
  - Sidebar template was hardcoding `experience[0]?.jobTitle` as the subtitle regardless of the target role. New `headline` field added to schema, AI prompt, and `normalizeResumeDraft`. Sidebar render now uses `headline || experience[0]?.jobTitle`.
  - **Key gotcha:** `normalizeResumeDraft` in `dashboard.js` explicitly whitelists fields — any new top-level resume field must be added there or it is silently dropped.
- [DONE] `{name}` chip added to filename builder (2026-05-26):
  - `b840e53` - `feat: add {name} variable to filename chip builder`
  - Added to `ALL_CHIPS` in `settings.js`, `buildFilename` in `modules/template.js`, preview substitution in `updateFilenamePreview`, and `getSuggestedFilenameBase` in `dashboard.js`.
- [DONE] Application Pack Actions complete on `main` (2026-05-26 to 2026-05-27):
  - Saved Jobs can launch resume-only and cover-letter-only generation.
  - Saved Jobs can prepare recruiter messages, follow-up messages, reminder text, short application answers, and application email drafts.
  - All actions remain review-first: nothing is sent, scheduled, attached, submitted, or form-filled automatically.
- [DONE, SUPERSEDED BY AI-ONLY FLOW] Fit Check v3 candidate work (2026-05-25):
  - `d1b1ea8` - `feat: add local Fit Check scoring after job page scan`
  - `d95e78e` - `docs: add Fit Check follow-up items to ROADMAP`
  - `5a58334` - `fix: allow scan when tab URL is unavailable due to activeTab scope`
  - `98d7e04` - `fix: improve job page detector coverage and apostrophe matching`
  - `7bed02c` - `feat: add Fit Check auto setting and context-menu support`
  - `4966109` - `feat: improve Fit Check keyword scoring with phrase matching and normalization`
  - `fdbc1fe` - `feat: add profile selector to Fit Check card for multi-profile users`
  - `55cd8ec` - `feat: add best-profile comparison to Fit Check card`
  - `13a94e7` - `fix: whitelist Fit Check AI review card payload`
- [DONE, REMOVED WITH LOCAL SCORER] Fit Check search-results detector refinement (2026-05-27):
  - `c30b005` - `fix: refine Fit Check search results detection`
  - Added search/listing path patterns and high-precision text patterns such as save-search and job-alert phrases.
  - Fixed the Glassdoor `/Job/...jobs-SRCH...` search-page false negative while preserving `/job-listing/...` single postings with content signals.
  - Added `isLikelySearchPage` to all `detectJobPage()` return objects.
  - Dashboard skip toast now distinguishes search/listing pages from generic non-job pages.
  - Added lightweight Node detector checks for LinkedIn, Indeed, Glassdoor, Greenhouse/Lever-style postings, JSON-LD, and plain non-job pages.
- [DONE] Saved Jobs workspace upgrades (2026-05-26):
  - `de17007` - `feat: add saved jobs stats bar` - compact Saved Jobs stats row showing total, strong matches, good matches, and developing/unscored jobs.
  - `90e4582` - `fix: support recently updated saved jobs sort` - Recently updated sort uses `updatedAt || createdAt`, newest first.
  - `0c12ce8` - `fix: cap large session scan payloads` - caps large temporary session scan text before `chrome.storage.session` writes while preserving scan metadata.
  - `a746e95` - `feat: launch resume and cover letter generation from saved jobs` - saved job cards can launch resume-only or cover-letter-only generation; existing Load into generator remains unchanged.
  - `a26f3b4` - `feat: use fit analysis context for saved job generation` - saved-job resume/cover-letter generation can pass `suggestedAngle`, `strongMatches`, and `possibleGaps` as advisory context. Possible gaps are caution areas only. No output schema changes and no content script changes.
- [DONE] Phase 2 Workday autofill improvements (`modules/autofillMatcher.js`, `settings/settings.js`):
  - `toMonthYear()` helper - converts freeform date strings to MM/YYYY; returns '' for unconvertible values so empty-fill guard fires.
  - `toMonth()` / `toYear()` helpers - extract two-digit month or four-digit year from freeform strings.
  - `splitDates()` - splits a combined "Oct 2020 - Dec 2021" dates string into [startStr, endStr]; uses `\p{Dash}` (Unicode property) to cover all dash variants.
  - Workday MM/YYYY combined date matchers - From+mm/yyyy and To+mm/yyyy signals; mutual exclusion guards removed because nearbyText bleed defeats them.
  - Workday split Month/Year date matchers (4 matchers) - match by `datesectionmonth`/`datesectionyear` id segments since Workday provides no label or placeholder on these inputs.
  - Iterate pattern in Workday date `get` functions - iterates all experience entries to find first parseable value, preventing flat-pass gate failure when experience[0] has year-only dates.
  - Experience location matcher - matches work location fields; excludes personal address, city, postal, country signals.
  - Experience location field added to My Profile settings UI - text input in each experience card, collected by `collectProfileFromForm()`. (`settings/settings.js`)
  - `EMPLOYMENT_FIELD_TYPES` reduced to `{employer, jobTitle}` - startDate/endDate removed to prevent Workday's 4 split-date inputs from collapsing the between-section gap below threshold.
  - `EXPERIENCE_ASSIGNABLE` set added - dates, location, bulletPoints are post-assigned by fieldIndex position after cluster detection rather than driving gap detection.
  - `regroupEmploymentMatches` assignable pass updated - applies `toMonth()`/`toYear()`/`toMonthYear()`/raw based on field id signals, with `splitDates()` fallback for profiles that store dates as a single string.
  - Test form added: `tests/autofill-multi-employment.html` - 30-field form with 11 hidden spacer inputs engineered to produce a fieldIndex gap exceeding the threshold, validating two-section grouping detection.
  - Known quirk: profiles where the dates separator is stored as an unusual Unicode dash may still need manual confirmation across profiles; `\p{Dash}` fix was applied.
- [DONE] Autofill graduation year and GitHub matching (2026-05-27):
  - `d9cd644` - `feat: improve autofill graduation year and GitHub matching`
  - Added `toGraduationYear()` helper and a select-only graduation year matcher that extracts the last four-digit year from education dates.
  - Multi-education regrouping preserves graduation-year extraction for later education sections.
  - Added GitHub, GitHub Profile, and GitHub URL signals to the existing portfolio matcher.
  - Added `tests/autofill-multi-education.html` and fixed the stale threshold comment in `tests/autofill-multi-employment.html`.
  - No `content.js`, dashboard, settings, manifest, or autofill fill-logic changes.
- [DONE] Storage cleanup after migration confidence (2026-05-27):
  - Provider settings and profile data now use local-only reads/writes.
  - Removed legacy `chrome.storage.sync` fallback migration for provider/profile data.
  - Other intentional `chrome.storage.sync` usage for low-sensitivity settings/history was left untouched.
- [DONE] Direct PDF Download removed/deferred for store-safety (2026-05-27):
  - Removed Direct PDF Download UI and dashboard code.
  - Removed `debugger` and `downloads` permissions from `manifest.json`.
  - Kept Print / Save as PDF export.
  - Print export keeps filename preference support through print-window document titles.
- [DONE] Job Discussion Chat follow-ups (2026-05-30):
  - Gated Job Chat entry points until job context exists.
  - Cleared stale Job Chat history when job context changes.
  - Added a "Discuss this job" button to the on-page Fit Check card.
  - Added "Use in Resume Refine" and "Use in Cover Letter Refine" actions on assistant chat replies.
  - Added keyboard focus styling for chat refine action buttons.
  - V1 chat refine actions prefill Refine only, do not auto-apply or generate, and treat chat guidance as positioning/emphasis guidance rather than new factual profile data.

## Current Main Branch State

Latest packaged extension code commit (2026-06-09) — all v4 fixes merged to main:

- `fix/v4-safe-release-blockers` merged: manifest `4.0.0`, reviseDraft hallucination loophole closed, Refine abort signal wired.
- `fix/v4-ats-grounding-guardrails` merged: `ATS_GROUNDING_RULE` constant, UI disclosure note above Apply button.

The approved v3 zip is at `C:\Coding\job-application-assistant-v3.0.0.zip` (runtime files only, version `3.0.0`, no `debugger`/`downloads` permissions).

The v4 submission zip is at `C:\Coding\job-application-assistant-v4.0.0.zip` (historical runtime package, version `4.0.0`).

The v4.0.1 maintenance package is at `C:\Coding\Chrome Web Store Zips\Job Application Assistant\job-application-assistant-v4.0.1.zip` (runtime files only, version `4.0.1`).

## Do Not Repeat

- Do not rebuild Saved Jobs.
- Do not redo Saved Jobs stats, recently-updated sorting, saved-job resume/cover-letter launch, or saved-job Fit Analysis advisory context for generation.
- Do not rebuild Fit Analysis.
- Do not send saved-job Fit Analysis advisory context to `content.js`; it is session/dashboard/drafting context only.
- Do not redo privacy/storage migration.
- Do not re-add legacy sync fallback migration for provider settings or profile data; private provider/profile storage is local-only.
- Do not redo storage quota guards.
- Do not redo the session scan payload cap.
- Do not rewrite roadmap docs unless the user asks.
- Do not redo Tab-Scoped Job Sessions and Draft Restore; the v4 development fix is complete and routes active job/draft workspace state through per-tab maps.
- Do not redo Job Discussion Chat follow-ups: entry gating, stale chat clearing, Fit Check card chat open, chat-to-Refine actions, and focus styling are complete.
- Do not add native multi-turn provider messages, chat history persistence, closed-side-panel Fit Check routing, or structured JSON chat actions unless explicitly selected as new scope.
- Do not reintroduce the local keyword-overlap Fit Check, automatic Fit Check runs, best-profile ranking, or its search/listing detector. Fit Check is intentionally AI-only and explicit.
- Do not send Fit Check AI internals to `content.js`; keep the card payload whitelisted and do not expose `suggestedAngle`, provider settings, API keys, raw profile data, or job text to the content script.
- Do not add AI to the autofill matcher - it is intentionally deterministic and rule-based.
- Do not redo graduation year select or GitHub portfolio matching in `modules/autofillMatcher.js`; those targeted matcher improvements are complete.
- Do not change `content.js`, the profile schema/storage (beyond documented UI additions), fill logic, or ATS-specific adapters unless the user explicitly requests it.
- Do not auto-submit forms or fill sensitive/legal/demographic fields.
- Do not guess missing work locations or invent months for year-only dates.
- Do not duplicate Education 1 into Education 2.

## Manual Tests Already Passed

- Saved Jobs tests passed.
- Fit Analysis tests passed.
- Privacy/storage readiness tests passed.
- Storage quota guard tests passed.
- Core quick flows passed.
- Workday autofill: Electric Playground (exp[2]) - all 4 split date rows fill correctly (07/2022, 09/2022). Multi-section grouping confirmed working.
- Fit Check Phase 3 final regression audit passed by code review after `13a94e7` fix. Verified:
  - `node --check dashboard/dashboard.js`
  - `node --check content.js`
  - `git diff --check -- dashboard/dashboard.js content.js` reported only line-ending normalization warnings.
  - Manual live Chrome extension test was not run in that audit session.
- The earlier Fit Check detector refinement was removed when local keyword scoring was retired. AI Fit Check now runs only after an explicit user action following a successful scan.
- AI-only Fit Check local verification passed on 2026-06-01:
  - `node --check dashboard/dashboard.js`
  - `node --check content.js`
  - `node --check settings/settings.js`
  - `node --check modules/jobChat.js`
  - `node --check modules/mock.js`
  - `node tests/autofillMatcher.test.js`
  - `node tests/pdfImport.test.js`
  - `git diff --check`
  - User confirmed full manual v3 smoke testing passed on 2026-06-02 before packaging.
- Autofill graduation year/GitHub matcher checks passed after `d9cd644`:
  - `node --check modules/autofillMatcher.js`
  - `git diff --check`
  - Manual live Chrome extension test was not run in that session.

## Future Roadmap

See `ROADMAP.md`. Do not duplicate the full roadmap here.

## Release Checklists

See `RELEASE_V4_CHECKLIST.md` for the completed v4.0 release-cycle checklist and packaging record.
See `RELEASE_V3_CHECKLIST.md` for the approved v3.0 package record.
See `RELEASE_V2_CHECKLIST.md` only as the historical checklist for the already-submitted and accepted v2.0 package.
A `RELEASE_V4.5_CHECKLIST.md` should be created when v4.5 scope is confirmed.

## Handover Maintenance Rule

Every time a gated action is completed:

1. Mark it `[DONE]`.
2. Add the commit/PR link if available.
3. Move the next waiting item into "Next Action Gate."
4. Remove or downgrade stale warnings so future agents do not repeat completed work.
