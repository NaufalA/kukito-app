# Code Review: Recipe Sharing via Share Sheet (Phase 2 v2)

## Summary

Phase 2 v2 replaces the abandoned QR approach with OS share-sheet file transfer:
`recipeShare.ts` (payload build/parse/sniff/share wrapper + pure id-collision helper),
`RecipeShareModal` (receive preview + Add), Share actions on `RecipeCard` and
`RecipeDetailModal`, picker routing in `ExportImportSection`, `launchQueue` receive
wiring in `App.tsx`, and manifest `file_handlers` in `vite.config.ts`. Phase 1's
`export.ts` was changed only by extracting the shared `downloadJsonFile` helper.

The implementation satisfies all ten Phase 2 requirements and conforms to `design.md`
(two documented, behavior-neutral deviations). Validation was independently re-run by
the reviewer: harness **23/23 PASS**, `tsc` clean of new errors, `build` PASS with the
built manifest verified.

One MINOR defect was found by adversarial probing beyond the harness: `parseRecipeShare`
does not type-check the remaining rendered scalar fields (`description`, `cuisine`,
`servings`, `difficulty`), so a crafted file with a non-primitive value in those fields
is accepted and crashes React (no error boundary) — and the `cuisine` path survives
"Add to Collection", poisoning `localStorage` so the Recipes tab crash-loops until data
is reset. This is the same validator-vs-renderer defect class as Phase 1 review findings
1–2, which required fixes.

## Requirements

Phase 2 requirements from `.ai/tasks/data-export-qr/task.md`:

- [x] Share entry points on `RecipeCard` and `RecipeDetailModal` header — `RecipeCard.tsx:65-73` (icon action, `stopPropagation`), `RecipeDetailModal.tsx:43-46` (header, before edit/delete)
- [x] Share hands a single-recipe `File` to `navigator.share` — `recipeShare.ts:182-208` (`canShare` gate at 193-198); harness P2-01 (file name/type/payload) and P2-08/10 (share branches)
- [x] Download fallback when file sharing unsupported/fails; dismissal silent — `recipeShare.ts:210-215` fallback, `203-205` `AbortError` → `'dismissed'` with no download (P2-09/10); toasts at `App.tsx:232-246` (no toast for `'dismissed'`)
- [x] Payload `{ type: 'kukito-recipe', version: 1, sharedAt, recipe }`, no settings/API key — `recipeShare.ts:28-50`; P2-01 asserts payload contains no `geminiApiKey`
- [x] Receive via `file_handlers` + `launchQueue` — `vite.config.ts:21-30`; built `dist/manifest.webmanifest` verified by the reviewer to contain `file_handlers` (`application/json` → `.json`, `navigate-client`); consumer at `App.tsx:208-229` with StrictMode-safe module-scope guard
- [x] Picker fallback routes recipe files; envelopes keep Phase 1 flow — `ExportImportSection.tsx:53-62` (sniff before `parseImportFile`), pass-through `SettingsView.tsx`, `App.tsx:536`; P2-02 sniff matrix; envelope files still hit the Phase 1 preview
- [x] Validation rejects malformed files before persist with a clear message (literal scope: string `title`; array `ingredients`/`steps`/`equipment`) — `recipeShare.ts:76-163`; P2-03 (29 cases, all prefixed `Invalid recipe file`). **Literal scope met, but the render-safety field list is incomplete — see Finding 1**
- [x] Preview modal with title, source timestamp, counts, **Add to Collection**; nothing persisted before Add — `RecipeShareModal.tsx:39-46` (title + `sharedAt.split('T')[0]` on a parser-guaranteed string), `59-71` counts, `105-110` Add; persistence only in `App.tsx:249-255` (`handleAddSharedRecipe`)
- [x] Add keeps free id, fresh id on collision, never overwrites — `recipeShare.ts:171-175`; P2-05 (incl. no input-mutation)
- [x] Success toast; existing UI patterns — toasts `App.tsx:232-255`; modal uses the established `fixed inset-0 z-50 bg-slate-950/85` overlay, dark cards, orange accents

Also verified: settings never enter the payload (P2-01); no network calls anywhere in
the send/receive path; recipe content rendered only through React text nodes (no
`dangerouslySetInnerHTML` in `src/`); filename slug strips all non-`[a-z0-9]` characters.

## Findings

### BLOCKER

- None

### MAJOR

- None

### MINOR

**1. `parseRecipeShare` accepts non-primitive `description`/`cuisine`/`servings`/`difficulty` — accepted input crashes React (no error boundary); `cuisine` poisons storage after Add**

- **File:** `src/services/recipeShare.ts` (validator) vs `src/components/recipes/RecipeShareModal.tsx`, `RecipeCard.tsx`, `RecipeDetailModal.tsx` (renderers)
- **Location:** `parseRecipeShare()` (`recipeShare.ts:102-160`) vs renders at `RecipeShareModal.tsx:54-55`, `RecipeCard.tsx:32,47`, `RecipeDetailModal.tsx:40,66,79,83`
- **Problem:** Validation covers `id`, `title`, `ingredients`/`steps`/`equipment` item shapes, and `tips`, but not the other scalar fields the UI renders. Verified empirically (reviewer probes, 2026-11-24):
  - Probe A: a payload with `description: {…}`, `cuisine: {…}`, `servings: {…}`, `difficulty: {…}` is **ACCEPTED** by `parseRecipeShare` (cast `recipe as Recipe` with no primitive check).
  - Probe B (real `react-dom/server` from repo deps): rendering an object as a JSX child **throws** `Objects are not valid as a React child` — including the `recipe.cuisine || 'Home Cooking'` fallback (truthy object wins the `||`). There is **no error boundary** in `src/` (grep: none), so the whole app unmounts to a white screen.
  - Consequence paths: object `description` crashes the **preview modal itself** (`RecipeShareModal.tsx:54-55`) before Add can be tapped — transient, reload recovers. Object `cuisine`/`servings`/`difficulty` are *not* rendered by the preview, so Add is reachable, the value is persisted via `updateRecipes`, and afterwards the **Recipes tab** (`RecipeCard.tsx:32`) or **recipe detail** (`RecipeDetailModal.tsx:79,83`) crash-loops on every open until the user clears all data via Settings — the same poisoned-storage failure mode as Phase 1 review finding 2.
  - App-generated files are unaffected (Gemini schema and `RecipeModal` always emit strings/numbers), but the cross-device sync threat model explicitly includes corrupt/hand-edited files — the standard applied in Phase 1's review.
- **Why it matters:** The feature's requirement is "validation rejects malformed recipe files before anything is persisted"; a type-invalid file passes validation, then crash-loops a core tab after a user action that looks legitimate (the preview even displays fine for the `cuisine` case). Recovery requires wiping site data.
- **Recommendation:** In `parseRecipeShare`, add primitive checks mirroring the existing item-shape guards: `description`/`cuisine`/`difficulty` must be `string` when present (undefined is render-safe); `servings`/`prepTimeMinutes`/`cookTimeMinutes` must be finite `number` when present (undefined renders `NaN` cosmetically — probe B3 confirms no throw, so numbers are a quality fix, primitives are the crash fix). Add the corresponding cases to the P2-03 rejection table.
- **Resolution (2026-11-24, user-approved fix):** Implemented in `recipeShare.ts` after the `tips` guard — optional-string checks for `description`/`cuisine`/`difficulty` and optional-finite-number checks for `servings`/`prepTimeMinutes`/`cookTimeMinutes` (with an explanatory comment referencing the crash paths). P2-03 rejection table extended to 35 cases plus a minimal-recipe acceptance assertion; the review's Probe A payload is now rejected (`Invalid recipe file: recipe.description must be a string`). Harness **23/23 PASS**, `tsc` only the pre-existing error, `build` PASS. Awaiting independent re-review.

### SUGGESTION

**2. `task.md` contains stale/contradictory status lines**

- **File:** `.ai/tasks/data-export-qr/task.md` — line 70 section header still reads "*(design ready, not implemented)*" directly above ten `[x]` checkboxes; line 20 still says "Awaiting: design approval → implementation → review."; the Status paragraph (line 14) runs the new IMPLEMENTED text straight into the old REOPENED rationale.
- **Problem:** The Status section is authoritative and correct, but the contradictory leftovers could mislead the next agent in the workflow into re-implementing or re-approving.
- **Recommendation:** Update the Phase 2 requirements header to "*(implemented)*", drop/replace line 20, and split the Status paragraph into the current IMPLEMENTED state and a clearly-labeled historical note.
- **Resolution (2026-11-24):** Done — requirements header now reads "*(implemented)*", the stale "Awaiting: design approval → implementation → review." line is replaced with a historical note, and `task.md` status is split into dated entries (review fix at top).

**3. Unrelated changes in the working tree: `package-lock.json` churn and untracked `.tool-versions`**

- **File:** `package-lock.json` (1,687 lines), `.tool-versions` (untracked, `nodejs 24.21.0`)
- **Problem:** Neither belongs to this feature. `package.json` is untouched (no new dependencies — the zero-dependency constraint holds); the lock diff is a stale-lockfile sync (`1.0.0` → `0.2.0` to match `package.json` at HEAD) plus registry patch bumps from an `npm install` run outside this task (environment/user-owned; also explains the precache figure drift 846 → 876 KiB in `test-results.md`).
- **Recommendation:** Exclude both from the Phase 2 commit so the feature diff stays reviewable; keep or commit them separately if the lockfile sync is wanted (it is harmless — build verified with it).
- **Resolution (2026-11-24, user decision):** `.tool-versions` is intentional repo tooling (asdf Node pin), and the lockfile sync must be committed to match `package.json`. `npm install` was re-run and both were committed together as a **chore commit `6044ef2`** (`chore: pin Node via .tool-versions and sync package-lock with package.json`), deliberately separate from the uncommitted Phase 2 feature diff. Build and harness re-verified after the install.

**4. Unsupported-version message claims "newer version" for corrupt inputs (inherited wording)**

- **File:** `src/services/recipeShare.ts:92-97`
- **Problem:** `version: 0`, `null`, or `"1"` are correctly rejected but reported as "created by a newer version of Kukito!" — inaccurate for corrupt/hand-edited files. This mirrors `export.ts` deliberately (consistency), and Phase 1's re-review already accepted this wording as an optional, non-blocking suggestion.
- **Recommendation:** Optional: branch the message for non-numeric or `< 1` values in both parsers together. Not required.

## Tests Reviewed

No test suite exists in the repo (per AGENTS.md). Validation actually performed by the reviewer:

- Phase 2 smoke harness (`/tmp/kukito-smoke/test-phase2.mjs`, real compiled sources; **recreated from scratch by the reviewer** because `/tmp` was wiped between sessions) — **23/23 PASS**: 12 Phase 1 regression checks (envelope contract, validation rejections, merge/replace, 30-cap, settings exclusion) + 11 share checks (round-trip, sniff matrix, 29-case rejection table, id-collision rule, download helper, all `shareRecipe` branches)
- Adversarial probes beyond the harness — Probe A (parser accepts non-primitive scalars → **confirmed gap behind Finding 1**), Probe B1/B2 (React throws on object children, incl. `||` fallback — real `react-dom/server`), Probe B3 (`NaN` renders without throwing — supports the recommendation's scoping)
- `npx tsc --noEmit` — **PASS with pre-existing error only**: `src/main.tsx(4,8) TS2882` (untouched file; no new type errors)
- `npm run build` — **PASS** (8 entries, 876.05 KiB precache; `dist/sw.js` generated); built `manifest.webmanifest` inspected and contains `file_handlers` exactly as designed
- `test-results.md` claims spot-checked against the re-run — accurate (its precache number differs only due to the lockfile sync noted in Finding 3)
- Browser/device flows — **NOT RUN** (no browser/device in this session): share sheet open/dismiss, file-tap → installed-PWA `launchQueue` launch, picker routing, Firefox fallback. Correctly documented as outstanding in `test-results.md`/`task.md`; not a code defect, still required before release
- Both stashes untouched (`stash@{0}` QR, `stash@{1}` pre-existing); no commits made

## Design Deviations

- `parseRecipeShare` returns `{ recipe, sharedAt }` rather than a bare `Recipe` (design §1 wording) — the preview requires the source timestamp; behavior-neutral, already documented in `task.md`.
- The id-collision rule lives in the pure service helper `addSharedRecipeToCollection` (design put it in `App.handleAddSharedRecipe`) — App delegates to it; makes the rule smoke-testable (P2-05). Behavior-neutral.
- The header Share button is shown even when `hideActions` hides edit/delete (AI-chat preview) — design didn't specify; reasoned and commented in code; sharing is read-only and safe there.
- No other deviations. `share_target` remains explicitly deferred as designed; zero new dependencies; QR stash untouched.

## Re-review (2026-11-24) — review fix

Scope: the Finding 1 fix in `parseRecipeShare`, the harness extension, the artifact
updates, and chore commit `6044ef2`. Independently verified (not taken from the
implementer's report):

**Fix correctness (`src/services/recipeShare.ts:162-177`)**

- Guards sit after the `tips` check, before the `as Recipe` cast: optional strings
  `description`/`cuisine`/`difficulty`, optional finite numbers
  `servings`/`prepTimeMinutes`/`cookTimeMinutes`. All throw with the
  `Invalid recipe file: …` prefix and name the field (harness asserts both).
- **Coverage re-audited against every JSX render of a recipe field in `src/components`:**
  `RecipeCard` (`cuisine:32`, `description:47`, times via `+`), `RecipeDetailModal`
  (`cuisine:40`, `description:66`, `servings:79`, `difficulty:83`), `RecipeShareModal`
  (`description:54-55`) — all guarded. Remaining fields: `title`/`id` (string guards),
  `ingredients`/`steps`/`equipment`/`tips` (item guards), times via `+` (primitive
  result), `isFavorite`/`isAiGenerated`/`matchedIngredientId` (grep: never rendered as
  JSX children — only `RecipeModal` save logic with `|| false`). No unguarded crash
  vector remains.
- **No false rejection of app-generated data:** RecipeModal coerces its number inputs
  with `Number(e.target.value)` on `type="number"` fields (→ finite numbers), and the
  Gemini path runs `z.fromJSONSchema(geminiRecipeSchema).parse(...)` where all six
  fields are required with `string`/`number` types — a null/non-primitive response
  fails parsing at creation and never reaches storage. So only hand-edited files hit
  the new rejections. `undefined` remains accepted for all six fields (render-safe:
  verified `NaN` renders without throwing, `null`/`undefined` children render empty).
- `Number.isFinite` is reachable, not dead code: `JSON.parse('{"x": 1e400}')` yields
  `Infinity`, so crafted files can encode non-finite numbers and are rejected.
- App-side surfacing unchanged and correct: `handleRecipeShareFile` toasts
  `err.message` (`App.tsx:197-205`), so the new messages appear as designed.

**Validation re-run by the reviewer (2026-11-24)**

- Recompiled current sources → harness **23/23 PASS**; P2-03 table now **35 cases**
  (29 + the 6 crash-vector cases) plus the minimal-recipe acceptance assertion — counts
  match the claims in `test-results.md`/`task.md`.
- Reviewer's Probe A payload now rejected: `Invalid recipe file: recipe.description
  must be a string`.
- `npx tsc --noEmit` — only pre-existing `src/main.tsx(4,8) TS2882`.
- `npm run build` — PASS (8 entries, 876.36 KiB); built manifest contains
  `file_handlers` exactly as designed.
- `npm ls --depth=0` — exit 0 (lockfile consistent with `node_modules` after `6044ef2`).

**Change-set / chore verification**

- `6044ef2` contains exactly `.tool-versions` (`nodejs 24.21.0`) + `package-lock.json`
  (version synced to `0.2.0`); no feature files; lockfile version matches
  `package.json` at HEAD. Working tree no longer carries lockfile churn — the feature
  diff is clean as intended.
- Stashes untouched (`stash@{0}` QR, `stash@{1}` pre-existing); no other commits.
- Artifacts consistent: `review.md` resolutions, `task.md` dated status entries +
  de-staled headers/lines, `test-results.md` 2026-11-24 section all match verified
  reality.

**Re-review finding**

### SUGGESTION

**R1. Two harness cases named "Infinity" actually serialize to `null`**

- **File:** `/tmp/kukito-smoke/test-phase2.mjs` (ad-hoc harness, not committed) —
  cases `cookTimeMinutes Infinity` (line 306) and the older `ingredient amount
  Infinity`; `test-results.md` line 48 describes them as "non-finite" cases.
- **Problem:** the payloads are built as JS objects and passed through
  `JSON.stringify`, which converts `Infinity` → `null`, so those cases exercise
  `null` rejection (still correct behavior, correct message) rather than the
  non-finite branch.
- **Why it matters:** the assertions are valid and the `Number.isFinite` guard is
  genuinely reachable via crafted `1e400` input (verified), but the case names and the
  `test-results.md` wording slightly overstate what is covered.
- **Recommendation (optional):** rename those cases to `… null` or build them as raw
  JSON strings (`"cookTimeMinutes": 1e400`) to cover the non-finite branch directly.

No BLOCKER, MAJOR, or MINOR findings on the fix.

## Final Status

APPROVED

**Re-review 2026-11-24:** Finding 1 is correctly and completely fixed — the scalar
guards close every recipe-field render-crash vector (re-audited across all
components), do not reject any app-generated recipe (RecipeModal/Gemini/zod paths
verified), and are covered by an extended 35-case rejection table; all validation
re-run independently passes (harness 23/23, tsc pre-existing-only, build PASS,
manifest intact). Suggestions 2–3 resolved (stale task lines; chore commit `6044ef2`
verified to contain only `.tool-versions` + synced `package-lock.json`); Suggestion 4
remains optional per Phase 1 precedent; new SUGGESTION R1 is a harness naming nuance
only.

**Update 2026-11-24 (later):** Browser/device verification of the share/receive flows
was performed by the user and passed ("it works fine") — the previously outstanding
item is closed. Feature changes committed; knowledge updated to `docs/`.
