# Feature: Data Export & QR Code Recipe Sharing → **Phase 2 v2: Recipe Sharing via Share Sheet**

> **Design revision 2026-10-04.** The original QR-code design has been **removed** from this
> file (fully preserved in git at `af90b87`; a superseded stub remains at the end for context).
> User review rejected QR (complex dense images, 2,953-byte capacity ceiling). The chosen
> replacement is **Option A — native share-sheet file transfer** (analysis and alternatives:
> `phase2-sharing-options.md`). **Phase 1 (data export/import) is complete and committed.**

---

# PHASE 2 v2 — Recipe Sharing via OS Share Sheet

## Objective

Let a user share a single recipe to another device — offline-first, on-device, with no
backend — by handing a small JSON file to the operating system's share sheet (Android
Quick Share / Bluetooth / messaging, iOS/macOS AirDrop / Messages…), and let the
receiving device preview and add the recipe to its collection.

## Current Behavior

- Phase 1 (committed, `af90b87`): full-data JSON export/import in Settings with a
  versioned envelope, strict validation (`parseImportFile`), Merge/Replace, and
  `ExportImportSection`'s file-picker + preview modal.
- No per-recipe sharing exists anywhere in the app.
- Phase 2 QR implementation exists only as a dormant stash (`stash@{0}`) — not to be
  restored.
- PWA manifest is Workbox `generateSW` (no custom service-worker logic); no
  `file_handlers` / `share_target` declared.
- `navigator.share` / `canShare` are unused anywhere.

## Desired Behavior

### Send

1. **Share** entry points: `RecipeCard` (card action) and `RecipeDetailModal` (header).
2. Tapping Share builds a single-recipe JSON `File` and calls
   `navigator.share({ files, title })` → the OS share sheet opens (Quick Share,
   AirDrop, Bluetooth, messaging, Drive… — transport is the OS's choice; local
   targets work fully offline).
3. Fallback when `navigator.canShare({ files })` is false (Firefox desktop) or share
   throws a non-abort error: **download the `.json` file** (same mechanism as Phase 1
   export) so the user can still send it through any channel.
4. User dismissing the share sheet (`AbortError`) is silent — not an error.

### Receive (layered, graceful degradation)

1. **Chromium file handler (primary)**: tapping a received `kukito-recipe*.json`
   launches the installed PWA via manifest `file_handlers` + `launchQueue` → parse →
   recipe preview modal → **Add to Collection**.
2. **File-picker fallback (universal, incl. iOS/desktop)**: the existing
   Settings → Import file input sniffs the file kind — full envelopes continue to the
   Phase 1 preview, single-recipe share files open the recipe preview. (iOS receive =
   AirDrop → Files app → Import → pick file.)
3. **Preview modal**: shows recipe title, source timestamp, and ingredient/step
   counts; actions **Add to Collection** / dismiss. Nothing is persisted before Add.

### Import semantics for a shared recipe

- If the recipe's `id` does not exist locally → add with its original `id` (so a later
  full sync recognizes it).
- If the `id` already exists → add with a fresh `id` (`recipe-<Date.now()>`) — never
  overwrite existing data (mirrors Phase 1 merge rule).
- Success → toast (`Recipe added! 🤌`), recipes state + storage updated via the
  existing `updateRecipes` helper.

### Platform behavior (verified via caniuse / MDN / Chromium docs, 2026-10-04)

**Send** (`navigator.share({ files })` gate → download fallback):

| Platform | Browser | Share sheet | Notes |
|---|---|---|---|
| Android | Chrome / Samsung Internet | ✅ full system sheet | Quick Share, Bluetooth, apps — local targets offline |
| iOS / iPadOS | Safari (14+) | ✅ system sheet | AirDrop, Messages, Mail |
| Windows | Chrome / Edge (89+) | ✅ share dialog | MDN confirms the popup launches; available targets depend on installed apps (clipboard/email/apps) |
| macOS | Safari (14+) / Chrome (89+) | ✅ system sheet | AirDrop to nearby devices — best PC→phone path |
| Linux | Chrome / Edge | ⚠️ share dialog, often sparse targets | Firefox (all OSes) has no file share → download fallback |
| Any | Firefox | ❌ `canShare({files})` false | automatic download fallback (works everywhere) |

**Receive** (file tap → preview, and universal picker):

| Platform | Tap received `.json` → installed PWA | Import picker fallback |
|---|---|---|
| Windows | ✅ Chrome/Edge 102+ installed PWA: registers `.json` in the Windows registry → right-click "Open with → Kukito" (or set default); first launch shows a permission confirmation | ✅ all browsers |
| macOS | ✅ Chrome/Edge installed PWA; ❌ Safari "Add to Dock" (WebKit has no `file_handlers`) | ✅ all browsers |
| Linux | ✅ Chrome/Edge installed PWA (Chromium desktop) | ✅ all browsers |
| Android | ⚠️ Chromium registers handlers for installed PWAs via WebAPK intent filters — **verify on device**; `.json` may default to another app | ✅ |
| iOS / iPadOS | ❌ no `file_handlers` / `share_target` | ✅ AirDrop → Files → Settings → Import → pick file |

Notes:
- The picker fallback makes every platform receive-capable regardless of PWA install
  state — receiving is never blocked, only one extra tap away.
- Cross-device examples: Android → Windows uses the Quick Share app for Windows;
  Mac/iPhone ↔ Mac uses AirDrop; everything else (email, chat, Drive, USB) is a
  share-sheet target or a manual file move of the downloaded fallback file.
- Known UX edge (see Open Questions): on desktops where the share dialog has few
  targets, dismissing it yields no file (dismissal is silent by design) — if testing
  shows confusion, add a secondary "Save .json" affordance to the Share action.

## Constraints

- Offline-first and on-device: no network calls in send/receive paths; no backend.
- Zero new dependencies (Web Share, manifest `file_handlers`, `launchQueue` are native).
- Strict validation before persist (same rationale as Phase 1: no error boundary +
  localStorage-only persistence = malformed records can crash-loop the app).
- Graceful degradation on unsupported browsers/platforms (documented caveats below).
- QR stash (`stash@{0}`) stays untouched; do not pop or apply it.

## Architecture / Flow

```
SEND                                       RECEIVE
RecipeCard / RecipeDetailModal            Chromium: tap .json → file_handlers
  │ shareRecipe(recipe)                      → launchQueue → getFile().text()
  ▼                                          Picker: Settings → Import → file chosen
recipeShare.ts                              │
  ├─ buildRecipeShareFile(recipe) → File    ▼
  ├─ canShare? navigator.share ─► OS sheet  App.tsx: sniff `type === 'kukito-recipe'`
  └─ else downloadJsonFile() (fallback)     │            else parseImportFile() (Phase 1)
                                            ▼
                                            recipeShare.ts: parseRecipeShare(json)
                                            │  reject → toast error, nothing written
                                            ▼
                                            <RecipeShareModal> preview
                                              └─ Add → id collision check → updateRecipes
                                                       → toast
```

## Implementation

### 1. `src/services/recipeShare.ts` (new)

Payload format (dedicated single-recipe format, NOT the Phase 1 envelope):

```json
{
  "type": "kukito-recipe",
  "version": 1,
  "sharedAt": "2026-10-04T12:00:00.000Z",
  "recipe": { "...full Recipe object..." }
}
```

Rationale: the receive UX is a single-recipe preview + Add, not the 4-count
Merge/Replace modal; a distinct `type` lets any file-input flow unambiguously route
the two file kinds; the format still obeys the "version is a hard gate" convention
(ADR 0001).

Exports:

- `buildRecipeShareFile(recipe): File` — `kukito-recipe-<slug>-<date>.json`,
  `type: application/json`.
- `parseRecipeShare(jsonString): Recipe` — throws
  `Invalid recipe file: …` messages. Validates: JSON object; `type === 'kukito-recipe'`;
  `version === 1`; `sharedAt` non-empty string; `recipe` non-null object with string
  `id`, string `title`, and array `ingredients` / `steps` / `equipment` (render-safety —
  the preview and RecipeCard call `.map` on these).
- `shareRecipe(recipe): Promise<'shared' | 'downloaded' | 'dismissed' | 'failed'>` —
  builds the File; `navigator.canShare({ files: [file] })` gate; `navigator.share`;
  catches `AbortError` → `'dismissed'` (silent); other failures or no support →
  download fallback; download failure → `'failed'`.

Shared download helper: extract the blob/anchor/`revokeObjectURL` body of
`downloadExportFile` into `downloadJsonFile(filename, contents)` in
`src/services/export.ts`, called by both (Phase 1 behavior unchanged).

### 2. Send UI — `RecipeCard.tsx` + `RecipeDetailModal.tsx` (modify)

- Add a Share action (Lucide `Share2`) styled like the existing card/header actions.
- Handler: `const result = await shareRecipe(recipe)` → `'failed'` shows the standard
  toast; `'shared' | 'downloaded'` → success toast (`Recipe shared! 🤌` /
  `Recipe file saved 🤌`); `'dismissed'` → nothing.
- Do **not** restore the stash's buttons — re-implement fresh (they were small).

### 3. Receive — App wiring (modify `src/App.tsx`)

- State: `sharedRecipe: Recipe | null`; render `<RecipeShareModal>` at app level
  (same `fixed inset-0 z-50` overlay pattern as Phase 1's preview).
- On mount, register `window.launchQueue?.setConsumer(...)` (guard: `"launchQueue" in
  window`) → `getFile()` → `text()` → `parseRecipeShare` → set state or toast error.
- `handleRecipeShareFile(text)` shared by launchQueue and the picker path.
- `handleAddSharedRecipe`: id-collision rule above → `updateRecipes([...recipes, r])`
  → toast → clear state.

### 4. Picker routing — `ExportImportSection.tsx` (modify)

- New optional prop `onRecipeShareFile: (json: string) => void`.
- In `handleFileSelected`, after `file.text()`: if `JSON.parse`-peek shows
  `type === 'kukito-recipe'` → call the prop and return; otherwise the existing
  `parseImportFile` path (a recipe file passed to `parseImportFile` is rejected
  safely today — `missing version or data` — but explicit routing gives iOS users the
  recipe preview instead of an error).

### 5. Manifest — `vite.config.ts` (modify)

Add to the PWA manifest:

```json
"file_handlers": [{
  "action": "/",
  "accept": { "application/json": [".json"] },
  "launch_type": "navigate-client"
}]
```

(Consumed on the client via `launchQueue`; the `action` URL stays in scope.)

**Explicitly deferred (stretch, not in this phase):** manifest `share_target`
(direct "share into Kukito" from Android's sheet). It requires intercepting POST
requests in the service worker → migrating Workbox from `generateSW` to
`injectManifest` with a custom SW — a meaningful, separable chunk. Receiving via
file handler + picker already satisfies the requirements.

## Files

### Create

- `src/services/recipeShare.ts` — payload build/parse, `shareRecipe` wrapper
- `src/components/recipes/RecipeShareModal.tsx` — receive preview + Add action

### Modify

- `src/services/export.ts` — extract `downloadJsonFile` helper (behavior unchanged)
- `src/components/recipes/RecipeCard.tsx` — Share action
- `src/components/recipes/RecipeDetailModal.tsx` — Share header action
- `src/components/settings/ExportImportSection.tsx` — recipe-file sniff + new prop
- `src/App.tsx` — shared-recipe state/handlers, `launchQueue` effect, modal render
- `vite.config.ts` — manifest `file_handlers`

## API Changes

None (no network APIs; `navigator.share`/`canShare`/`launchQueue` are browser APIs).

## Data / Database Changes

None — recipes reuse the existing `kukito_recipes_v1` collection via `updateRecipes`.

## Configuration

- PWA manifest gains `file_handlers` (still `generateSW`; no custom service worker).

## Error Handling

| Failure | Behavior |
|---|---|
| User dismisses share sheet | silent (`AbortError` → `'dismissed'`) |
| No Web Share file support / share error | download fallback; toast on fallback failure |
| Invalid/malformed recipe file | `Invalid recipe file: …` → toast; nothing persisted |
| Recipe `id` collision | add with fresh id (never overwrite) |
| `launchQueue` unsupported (iOS/Firefox/in-tab) | no handler registered; picker path works |
| Shared file is actually a Phase 1 envelope | routed by sniff to the existing envelope preview |

## Security Considerations

- Recipe content rendered only through React text nodes (escaped); no
  `dangerouslySetInnerHTML` anywhere in this flow.
- Validation before persist (string `title`, array fields) prevents the localStorage
  crash-loop class of bug documented in `docs/data-export-import.md`.
- Files carry recipe data only — settings/API key never enter the payload (same
  export-scope rule as Phase 1).
- Share sheet destinations are user-chosen; the app performs no uploads.

## Testing

- **Harness** (`/tmp/kukito-smoke`, real compiled sources): `buildRecipeShareFile` →
  `parseRecipeShare` round-trip EXACT; rejections (wrong type, version 2, missing
  `title`, non-array `ingredients`, non-object recipe); id-collision rule; envelope vs
  recipe-file sniff; `downloadJsonFile` produces expected filename/contents.
  Re-run Phase 1 checks (12) to confirm `export.ts` refactor didn't regress.
- **Repo**: `npx tsc --noEmit` (pre-existing `main.tsx` error only), `npm run build`.
- **Manual / device (documented as not performed if no device)**: share sheet on a
  real phone (localhost/HTTPS), file-tap → installed-PWA launch, picker route,
  Firefox download fallback.

## Edge Cases

- Recipe with huge text → file size trivial (no QR-style ceiling).
- Sharing while offline → works (no network in path).
- Receiving a recipe file that is also a full-sync duplicate (same id) → fresh id add.
- `launchQueue` consumer registered before first paint (effect runs on mount — must
  not miss launches; register unconditionally when available).
- PWA not installed → file_handlers inert → picker fallback (works in any tab).
- Slug collision in filename → harmless (filename only).

## Open Questions

- Desktop share-dialog dismissal yields no file (silent by design). If testing shows
  confusion on Windows/Linux, add a secondary "Save .json" affordance to the Share
  action (small follow-up, not blocking).
- Stretch `share_target` (Android share-sheet → straight into Kukito, custom SW
  migration) — deferred unless requested.
- Whether to expose "Share" anywhere else (e.g. AI-chat recipe cards) — out of scope
  unless requested; entry points are RecipeCard + RecipeDetailModal per requirements.

## Implementation Notes

- Follow the Phase 1 codebase patterns: services own format/validation; App owns
  state; modals use the established overlay classes; errors surface via toast or
  inline blocks — never thrown past React.
- Knowledge update after approval: extend `docs/` (recipe-sharing section — likely a
  new `docs/recipe-sharing.md` or a section appended to `docs/data-export-import.md`)
  and note the QR → share-sheet pivot (candidates for a short ADR).
- Restore instructions for the QR stash are obsolete; `task.md` Phase 2 restore
  section is superseded (stash kept dormant per user decision).

---

# SUPERSEDED — Original QR design (reference only, do not implement)

## Objective *(original)*

Enable users to sync their Kukito! data between devices (PC ↔ Mobile) via JSON file export/import, and share individual recipes with others via QR code scan.

*(Phase 1 half of this objective shipped; the QR half is replaced by the design above.)*
