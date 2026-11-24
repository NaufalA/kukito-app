# Test Results: Data Export & Recipe Sharing

Validation performed 2026-10-04 (Phase 2 v2 — share-sheet implementation), re-run
2026-11-24 after the review fix (parser scalar-field guards).

## Tests

Service-level smoke test — executes the **real compiled sources** of
`src/services/export.ts`, `src/services/recipeShare.ts`, and `src/services/storage.ts`
(via `tsc --module commonjs` into `/tmp/kukito-smoke/out`, run under Node 24 with a
`localStorage` polyfill and DOM/navigator stubs where needed).

Harness: `/tmp/kukito-smoke/test-phase2.mjs`

### Phase 2 v2 — Recipe sharing via share sheet (11 checks): **11/11 PASS**

- PASS — `buildRecipeShareFile` → `parseRecipeShare` round-trips EXACTLY (filename
  pattern, `application/json` type, `sharedAt` preserved, no settings/API key in payload)
- PASS — `isRecipeShareFile` sniffs recipe files vs export envelopes vs garbage vs
  arrays (never throws)
- PASS — `parseRecipeShare` rejects 29 malformed-payload cases (wrong type, version
  `2`/`"1"`/missing, missing/empty `sharedAt`, missing/null/array recipe, empty id,
  non-string title, non-array ingredients/steps/equipment, null items, non-string
  names/units/headlines/descriptions, non-finite amounts, non-string
  `ingredientNames` entries, non-array `tips`) — every message starts with
  `Invalid recipe file` and names the offending field
- PASS — `parseRecipeShare` gives a `Settings → Data Sync` hint for a full data
  export file (file-handler default-open scenario)
- PASS — `addSharedRecipeToCollection`: keeps a free id, fresh `recipe-<ts>` id on
  collision, never overwrites or mutates existing data
- PASS — `downloadJsonFile` writes expected filename/contents and revokes the object URL
- PASS — `downloadExportFile` still downloads a valid version-1 envelope (Phase 1
  regression after the `downloadJsonFile` extraction)
- PASS — `shareRecipe` without Web Share support → downloads the recipe file
- PASS — `shareRecipe` with `canShare() === false` → downloads (Firefox desktop path)
- PASS — `shareRecipe` branches: share success → `'shared'`; `AbortError` dismissal →
  `'dismissed'` with **no** download; other share error → download fallback
- PASS — `shareRecipe` reports `'failed'` when the download fallback also fails
  (no DOM)

### 2026-11-24 re-run after the review fix (23 checks): **23/23 PASS**

The harness was recompiled from the real sources and re-run after adding scalar-field
guards to `parseRecipeShare`:

- P2-03 rejection table extended **29 → 35 cases** with the review's crash vectors:
  non-string `description`/`cuisine`/`difficulty` (object/array/number) and
  non-finite/non-number `servings`/`prepTimeMinutes`/`cookTimeMinutes` — each message
  starts with `Invalid recipe file` and names the offending field
- New assertion in P2-03: a **minimal recipe** (only `id`/`title` + empty arrays) is
  still accepted, proving the optional scalar fields remain render-safe when omitted
- Adversarial probe re-run: the crafted payload from the review's Probe A (non-primitive
  scalar fields) is now **rejected** — `Invalid recipe file: recipe.description must be a string`
- All other 22 checks unchanged and passing (Phase 1 regressions + share paths)
- Re-run once more **after `npm install`** (lockfile sync, chore commit `6044ef2`) — 23/23 again
- Reviewer re-review re-run (2026-11-24): recompiled current sources → **23/23 PASS**;
  Probe A payload rejected (`recipe.description must be a string`); `build` PASS
  (876.36 KiB); `npm ls --depth=0` exit 0. One noted nuance (SUGGESTION R1 in
  `review.md`): the two cases named "Infinity" serialize to `null` via
  `JSON.stringify`, so they exercise `null` rejection — the `Number.isFinite` guard
  itself is reachable via crafted `1e400` input (verified: `JSON.parse` → `Infinity`).

### Phase 1 regression (12 checks) — **12/12 PASS** (re-run after `export.ts` refactor)

All 12 original checks pass unchanged (envelope contract, validation rejections
`exportedAt`/version/item-shape, merge/replace semantics, 30-cap, settings exclusion).

**Combined: 23/23 PASS** (2026-10-04).

### Phase 2 QR (historical) — superseded, not run

The QR checks recorded in git history (6 checks, byte-API re-run never completed) are
obsolete: the QR approach was rejected 2026-10-04 and the implementation lives dormant
in `stash@{0}`. Not applicable to the current design.

## Build

- `npm run build` — PASS (2026-10-04; precache 8 entries / 846.45 KiB; built manifest
  verified to contain `file_handlers` with `accept: application/json [.json]`)
- `npm run build` — PASS (2026-11-24; precache 8 entries / 876.34 KiB — size shift is
  from the synced lockfile's dependency patch updates, chore commit `6044ef2`; built
  `dist/manifest.webmanifest` re-verified to contain `file_handlers`)

## Lint / Static Analysis

- `npx tsc --noEmit` — only the pre-existing error unrelated to this task:
  `src/main.tsx(4,8): TS2882` (side-effect import of `./index.css`). `src/main.tsx`
  is untouched; **no new type errors** were introduced.

## Notes

- No lint/test scripts exist in this repository (per AGENTS.md); the smoke test is an
  ad-hoc harness kept outside the repo (`/tmp/kukito-smoke/`), not a committed suite.
- `vite.config.ts` is outside `tsconfig.include` (`["src"]`), so the `file_handlers`
  manifest member is validated by the production build + manifest inspection above.
- Browser/runtime smoke test: **verified by the user on 2026-11-24 — "it works fine."**
  (share sheet open/send, receive → preview → Add to Collection, and the fallback paths
  were exercised on a real device/browser; the four flows previously listed as unverified
  are now considered confirmed by user testing.) The flows for the record:
  - share sheet open/dismiss on a real phone (needs HTTPS/localhost + device)
  - file-tap → installed-PWA `launchQueue` launch (needs installed Chromium PWA;
    first launch shows the OS permission confirmation)
  - Settings → Import picker routing of a recipe file
  - Firefox desktop download fallback
- Two early harness failures (P1-06/P1-07) were **fixture bugs in the test** (expected
  `'recipe-1'` but the fixture id is `'recipe-1712345678901'`), not implementation
  bugs — fixed in the harness, then 23/23.

## Failures

- None.
