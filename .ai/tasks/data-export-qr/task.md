# Data Export & Recipe Sharing

## Objective

Enable users to sync their Kukito! data between devices (PC ↔ Mobile) via JSON file export/import, and share individual recipes directly between devices.

The work is split into two independent phases:

1. **Phase 1 — Data Export/Import**: full-data sync via JSON file (Settings) — ✅ shipped (`af90b87`)
2. **Phase 2 — Recipe Sharing**: single-recipe share (Recipes) — **v2 design: OS share-sheet file transfer** (the QR approach was abandoned on 2026-10-04)

## Status

**2026-11-24 — KNOWLEDGE UPDATE (Phase 2 COMPLETED).** Durable knowledge promoted from this task into `docs/`:

- **Created** `docs/recipe-sharing.md` — behavior reference (send/fallback paths, v1 single-recipe payload contract, both receive paths, preview/add semantics, validation rules with the no-error-boundary rationale, platform matrix, deferred `share_target`, implementation map).
- **Created** `docs/decisions/0002-share-sheet-file-transfer.md` — ADR for the share-sheet decision (QR rejected, clipboard/WebRTC/backend rejected, `share_target` deferred; consequences).
- **Updated** `docs/data-export-import.md` — cross-link: the Settings Import picker sniffs recipe-share files and routes them to the recipe preview.
- **Updated** `README.md` — intro sentence, Share Recipes bullet under Recipe Collection, docs tree, services tree (`recipeShare.ts`).

Temporary task artifacts (checklists, probe notes, review history) intentionally stay in `.ai/tasks/data-export-qr/` and are not promoted.

**2026-11-24 — PHASE 2 v2: DEVICE-TESTED BY USER ("it works fine") → COMMITTED (`76de903`), KNOWLEDGE UPDATE.** User verified the share/receive flows on a real device/browser (see `test-results.md`). Feature changes committed; durable knowledge promoted to `docs/recipe-sharing.md` + `docs/decisions/0002-share-sheet-file-transfer.md`.

**2026-11-24 — PHASE 2 v2 RE-REVIEW: APPROVED (see `review.md`).** The reviewer independently re-verified the fix: scalar guards close every recipe-field render-crash vector (full re-audit of JSX render paths in `src/components`), no false rejection of app-generated recipes (RecipeModal `Number(...)` coercion + Gemini `z.fromJSONSchema` required typed fields), `Number.isFinite` reachable via crafted `1e400` input. Validation re-run by the reviewer: harness **23/23 PASS** (35-case table), Probe A payload rejected, `tsc` only the pre-existing error, `build` PASS, manifest intact, `npm ls` exit 0. Chore commit `6044ef2` verified to contain exactly `.tool-versions` + synced `package-lock.json`. One new SUGGESTION (R1): two harness cases named "Infinity" serialize to `null` — naming nuance only, no code change required.

**2026-11-24 — PHASE 2 v2 REVIEW FIXES: IMPLEMENTED, awaiting re-review.** The review's MINOR finding was fixed at the user's request: `parseRecipeShare` now type-checks the remaining rendered scalar fields (`description`/`cuisine`/`difficulty` as optional strings; `servings`/`prepTimeMinutes`/`cookTimeMinutes` as optional finite numbers), so crafted files carrying non-primitive values are rejected with `Invalid recipe file: recipe.<field> must be …` before the preview (and before any persistence). Harness rejection table extended (29 → 35 cases, plus a minimal-recipe acceptance assertion); **23/23 PASS**, `npm run build` PASS, `npx tsc --noEmit` only the pre-existing `main.tsx` error. Suggestion 3 was resolved per user decision as a separate chore commit `6044ef2` (`.tool-versions` + synced `package-lock.json`), keeping the Phase 2 feature diff clean. See `review.md` follow-up section.

**2026-11-24 — PHASE 2 v2 REVIEW: CHANGES_REQUIRED (1 MINOR + 3 SUGGESTION, see `review.md`).** Reviewer independently re-ran all validation (harness 23/23, tsc, build + manifest inspection) and probed beyond the harness: `parseRecipeShare` accepts non-primitive `description`/`cuisine`/`servings`/`difficulty` (Probe A) and React throws on object children with no error boundary (Probe B) — object `cuisine` survives Add and crash-loops the Recipes tab. Fix: primitive-type checks in the parser + rejection-table cases. Suggestions: stale `task.md` lines, unrelated `package-lock.json`/`.tool-versions` in the change set, inherited version-message wording. Browser/device flows still unverified.

**2026-10-04 — PHASE 2 v2: IMPLEMENTED.** Design approved for implementation and implemented the same day (see `design.md`). Validation: smoke harness **23/23 PASS** (12 Phase 1 regression + 11 new share checks, real compiled sources), `npm run build` PASS (built manifest verified to contain `file_handlers`), `npx tsc --noEmit` — only the pre-existing `main.tsx` error. See `test-results.md`. Browser/device verification (share sheet, file-tap launch, picker routing) not performed in this session. Awaiting review. User rejected the QR approach after review (visually dense/complex QR images; the 2,953-byte capacity ceiling is fundamental). Alternatives were analyzed in `phase2-sharing-options.md` (share-sheet file transfer, clipboard payload, WebRTC P2P, native shell; direct browser Bluetooth/NFC ruled out as platform-impossible). User decision:

- **Direction: Option A — native share-sheet file transfer** (Web Share API; Quick Share / AirDrop / messaging as OS transports; receive via `file_handlers` + existing file-picker fallback). Offline-first, no backend, zero new dependencies.
- **QR stash (`stash@{0}`): keep dormant** — retained untouched, NOT planned for restoration.
- `design.md` has been **rewritten for Phase 2 v2** (the original QR design is preserved in git at `af90b87`; a superseded stub remains at the end of `design.md`).

(The QR rejection rationale above is historical; see the 2026-11-24 review/fix entries for the current state.)

**Phase 1 — Data Export/Import: COMPLETED (committed `af90b87`, 2026-10-04).**

- Service smoke test — PASS, 12/12 checks (see `test-results.md`)
- `npm run build` — PASS; `npx tsc --noEmit` — only the pre-existing `src/main.tsx` CSS-import error
- Browser/runtime smoke test — not performed (no desktop browser connected)

**Phase 1 review (2026-10-03)**: `review.md` returned CHANGES_REQUIRED (2 MINOR + 2 SUGGESTION). All four findings were addressed the same day at the user's request:

1. **MINOR** — `parseImportFile` now requires a non-empty string `exportedAt`, so the preview modal's `exportedAt.split('T')` dereference can no longer crash on validator-accepted input.
2. **MINOR** — item-shape validation in `parseImportFile` (every record must be a non-null object with a string `id`, else `data.<key> contains malformed records`), plus `handleConfirmImport` wrapped in try/catch with `Import failed: …` rendered inside the preview modal — apply/persist errors can no longer fail silently or close the modal on failure.
3. **SUGGESTION** — `version !== 1` (including string versions like `"1"`) rejected with an "unsupported version … newer version of Kukito!" message.
4. **SUGGESTION** — storage write failures during import (e.g. quota exceeded) surface through the same try/catch instead of leaving a silent partial write.

Re-validated after the fixes: smoke test **12/12 PASS** (4 new checks), `npm run build` PASS, `npx tsc --noEmit` only the pre-existing error.

**Re-review (2026-10-03)**: `review.md` re-review section verified all four fixes with an adversarial probe against the compiled sources (original crash paths closed, error-prefix contract intact, no regressions in the 8 original checks). Verdict: **APPROVED** (one optional SUGGESTION: unsupported-version message wording for non-newer inputs like `version: 0` — no changes required). Remaining validation: browser round-trip of the file picker flow.

**Knowledge update (2026-10-03)**: Phase 1 durable design and behavior promoted to project documentation:

- `docs/data-export-import.md` — behavior reference (export scope, v1 envelope contract, import flow/merge semantics, validation rules with rationale, error handling, storage notes)
- `docs/decisions/0001-versioned-json-envelope.md` — ADR for the versioned-envelope decision (alternatives, settings exclusion, strict validation, consequences)
- `AGENTS.md` quirk #8 corrected (the `docs/` directory now exists)

Note: `design.md` has since been rewritten for Phase 2 v2 (original QR content lives in git at `af90b87`); `test-results.md` Phase 2 QR results remain stale/historical.

**Dormant QR stash (historical, 2026-10-03 →)** — superseded by the v2 decision; steps below retained only in case QR is ever re-selected:

- Stash entry: `stash@{0}` — *"Phase 2 Recipe QR: qrCode.ts (byte payload + EC L fix), QR display/scan modals, Share buttons, qrcode/jsqr/lz-string deps, App.tsx QR wiring patch"*
  (the pre-existing `stash@{1}` "WIP on ingredients-export" is untouched)
- Contains: `src/services/qrCode.ts`, `RecipeQrCodeModal.tsx`, `RecipeQrScanModal.tsx`, `RecipeCard.tsx` + `RecipeDetailModal.tsx` Share-button changes, `package.json`/`package-lock.json` (qrcode/jsqr/lz-string/@types/qrcode deps), and `.ai/tasks/data-export-qr/app-tsx-qr-wiring.patch` (App.tsx could not be pathspec-stashed, so its QR wiring was removed manually; restore = `git stash pop` + `git apply` the patch)
- The byte-payload QR fix was build-validated but its smoke-test re-run was never completed (see `test-results.md`) — moot unless QR is re-selected.

## Requirements

### Phase 1 — Data Export/Import *(completed)*

Scope: **ingredients, equipment, recipes, deduction history**. Settings are explicitly excluded (export files never contain the API key).

- [x] Export the four collections as a downloadable JSON file (`kukito-export-YYYY-MM-DD.json`)
- [x] Envelope format: `{ version: 1, exportedAt, data: { ingredients, equipment, recipes, deductionHistory } }`
- [x] Import from a JSON file with a preview step showing incoming record counts before applying
- [x] Two import modes: **Merge** (dedupe by id; imported records never overwrite existing ids) and **Replace** (overwrite all four collections)
- [x] Deduction history capped at 30 records after import (matches storage limit); merge dedupes by record id
- [x] Validation: reject non-JSON, missing `version`/`data`, and non-array collections with a clear error message
- [x] Persist via `storageService`, including the new bulk setter `setDeductionHistory()`
- [x] Success surfaces as a toast; parse/validation failures surface as an inline error in the Settings section
- [x] UI lives in Settings (`ExportImportSection`), shows current record counts, follows existing design patterns

### Phase 2 — Recipe Sharing (v2, share sheet) *(implemented)*

- [x] Share entry points: Share action on `RecipeCard` and in the `RecipeDetailModal` header
- [x] Tapping Share hands a single-recipe JSON `File` to the OS share sheet via `navigator.share` (Android Quick Share, iOS/macOS AirDrop, messaging, etc.); local transports work fully offline
- [x] Fallback: download the recipe `.json` when Web Share file support is missing (e.g. Firefox desktop) or sharing fails; user dismissing the share sheet is silent
- [x] Payload format: `{ type: 'kukito-recipe', version: 1, sharedAt, recipe }` — full recipe; settings/API key never included
- [x] Receive (Chromium): manifest `file_handlers` + `launchQueue` — tapping a received file opens the installed PWA → preview
- [x] Receive (universal, incl. iOS/desktop): Settings → Import file picker routes recipe-share files to the recipe preview; full envelopes continue through the existing Phase 1 flow
- [x] Validation rejects malformed recipe files with a clear message **before anything is persisted** (render-safety: string `title`; array `ingredients`/`steps`/`equipment`)
- [x] Preview modal shows title, source timestamp, ingredient/step counts, and **Add to Collection**; nothing is persisted before Add
- [x] Add keeps the original id when absent; on id collision adds with a fresh id (never overwrites existing data)
- [x] Success surfaces as a toast; UI follows existing design patterns (dark theme, orange accents, rounded cards, mobile-first)

(Checkboxes = implemented and covered by the harness/build validation; the browser/device flows
listed in `test-results.md` remain unverified in this session and are for the review/device pass.)

## Implementation Status

### Phase 1 — Data Export/Import: **implemented & committed (`af90b87`)**

- `src/services/export.ts` — envelope, download, parse/validate, merge/replace apply
- `src/services/storage.ts` — `setDeductionHistory()` bulk setter
- `src/components/settings/ExportImportSection.tsx` — section UI + import preview modal
- `src/components/settings/SettingsView.tsx` — `exportCounts` / `onImportData` props wired
- `src/App.tsx` — `handleImportData` handler + prop wiring
- Docs: `docs/data-export-import.md`, `docs/decisions/0001-versioned-json-envelope.md`, README/AGENTS updates

Verified: 12/12 smoke checks; review findings 1–2 + suggestions 3–4 addressed and re-reviewed APPROVED (see Status).
Remaining: [ ] browser round-trip verification of the file picker flow

### Phase 2 — Recipe Sharing (v2): **IMPLEMENTED (2026-10-04), review fix applied, RE-REVIEWED APPROVED (2026-11-24)**

Implemented per `design.md`:

- **Create**: `src/services/recipeShare.ts` (payload build/parse, sniff, `shareRecipe`, `addSharedRecipeToCollection`),
  `src/components/recipes/RecipeShareModal.tsx` (receive preview + Add to Collection)
- **Modify**: `RecipeCard.tsx` + `RecipeDetailModal.tsx` (Share actions → `onShare`),
  `ExportImportSection.tsx` (recipe-file sniff → `onRecipeShareFile`), `SettingsView.tsx`
  (prop pass-through), `App.tsx` (state, `handleRecipeShareFile`, launchQueue effect with
  StrictMode-safe module-scope guard, `handleShareRecipe` toasts, `handleAddSharedRecipe`,
  modal render), `vite.config.ts` (manifest `file_handlers`),
  `export.ts` (`downloadJsonFile` extraction — Phase 1 behavior unchanged)
- **Validation**: 23/23 harness checks, build PASS, tsc clean of new errors (see `test-results.md`)

Small implementation detail vs design wording (documented, no behavior change): `parseRecipeShare`
returns `{ recipe, sharedAt }` (the preview needs the source timestamp) rather than a bare `Recipe`,
and the id-collision rule lives in the pure service helper `addSharedRecipeToCollection` (App calls
it) so it is smoke-testable.

Superseded QR implementation (dormant, in `stash@{0}` — do not restore): `qrCode.ts`, `RecipeQrCodeModal.tsx`, `RecipeQrScanModal.tsx`, Share buttons, qrcode/jsqr/lz-string deps.

## Artifacts

- `design.md` — Phase 2 v2 design (share sheet); original QR design in git at `af90b87`
- `phase2-sharing-options.md` — options analysis + platform reality check that led to the v2 decision
- `task.md`, `test-results.md`, `review.md`
- Promoted to `docs/`: `docs/data-export-import.md`, `docs/decisions/0001-versioned-json-envelope.md`

## Next Step

**COMPLETED.** Phase 2 shipped (`76de903`), user device-tested, re-review APPROVED,
knowledge updated to `docs/`. Remaining optional items: SUGGESTION R1 (harness case
naming, ad-hoc harness only), optional version-message wording (Phase 1 precedent),
and the deferred `share_target` stretch goal. The docs/README changes from the
knowledge update are pending a commit.
