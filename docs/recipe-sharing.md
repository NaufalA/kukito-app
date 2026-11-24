# Recipe Sharing (share sheet)

Kukito! can send a **single recipe** to another device as a small JSON file through
the operating system's share sheet — Android Quick Share / Bluetooth / messaging,
iOS·macOS AirDrop / Messages, and so on — fully offline, with no backend and zero
new dependencies. The receiver gets a preview and adds the recipe to their
collection; nothing is written until they confirm.

This is separate from [Data Export & Import](data-export-import.md), which moves the
**whole kitchen** (four collections) from Settings. Recipe sharing lives next to the
recipe itself (Recipes tab) and uses a different, single-recipe payload.

Design rationale: [ADR 0002 — Share-sheet file transfer for single recipes](decisions/0002-share-sheet-file-transfer.md).

## Sending

- **Entry points:** the Share action on a recipe card and in the recipe detail
  modal header.
- `shareRecipe()` (`src/services/recipeShare.ts`) builds a `File` and calls
  `navigator.share({ files, title })` when `navigator.canShare({ files })` is
  true — the OS share sheet opens and the user picks the transport.
- **Fallbacks:** no Web Share file support (Firefox desktop) or a share failure →
  the same file is downloaded instead (`kukito-recipe-<slug>-YYYY-MM-DD.json`), so
  it can still be sent through any channel (email, chat, Drive, USB).
- **User dismissing the share sheet is not an error** — no toast, no download.

## Payload format (v1 single-recipe contract)

```json
{
  "type": "kukito-recipe",
  "version": 1,
  "sharedAt": "2026-11-24T12:00:00.000Z",
  "recipe": { "id": "recipe-…", "title": "…", "…": "…" }
}
```

Rules (external contract between builds, same discipline as ADR 0001):

- `type` identifies the file; `version` must be exactly the number `1`, otherwise
  the file is rejected with an "unsupported version … newer version of Kukito!"
  message.
- `sharedAt` is an ISO-8601 timestamp shown in the receive preview.
- **Settings and the Gemini API key are never part of the payload** — a shared
  file contains only the recipe.
- Unknown keys are ignored.

## Receiving

Two paths, both funneling into the same handler (`handleRecipeShareFile` in
`App.tsx`):

1. **Chromium installed PWA (primary):** the manifest declares `file_handlers` for
   `application/json` → tapping a received `.json` launches the installed PWA via
   `launchQueue`, which reads the file and opens the recipe preview. Safari (iOS /
   macOS "Add to Dock") does not support `file_handlers`.
2. **Settings → Import file picker (universal):** the picker sniffs the file
   (`isRecipeShareFile`) before the Phase 1 envelope parser — recipe-share files
   open the recipe preview, full export files continue through the
   [Phase 1 import flow](data-export-import.md). This is the receive path on iOS
   (AirDrop → Files app → Settings → Import) and any browser without
   `launchQueue`.

The receive preview (`RecipeShareModal`) shows the title, source date, and
ingredient/step/tool counts. **Nothing is persisted until "Add to Collection"** —
the parsed recipe is held in component state only.

## Add semantics

- The incoming recipe keeps its **original `id` when that id is free**, so a later
  full sync recognizes it as the same record.
- On **id collision** it is added with a fresh `recipe-<timestamp>` id.
- Existing recipes are **never overwritten** (mirrors the Phase 1 merge rule).

## Validation

Parsing is strict and happens **before anything is persisted**; every rejection is
an error prefixed **`Invalid recipe file:`** (a UI contract — the receive handler
surfaces the message verbatim as a toast). Checks include:

- JSON object with `type: "kukito-recipe"`, `version: 1`, non-empty `sharedAt`;
- recipe shape: non-empty string `id`, string `title`, arrays for
  `ingredients`/`steps`/`equipment` with fully typed items (string names/units/
  headlines, finite numeric amounts), string-array `tips`;
- scalar fields rendered directly by the UI (`description`, `cuisine`,
  `difficulty` as strings; `servings`, `prepTimeMinutes`, `cookTimeMinutes` as
  finite numbers) — `undefined` is allowed, non-primitives are rejected;
- a full data-export file gets a hint to import it from
  **Settings → Data Sync** instead.

Why so strict: the app has **no error boundary** and renders recipe fields
directly, so a non-primitive value (e.g. `cuisine: {}`) in a hand-edited file would
white-screen the app — and because "Add to Collection" persists the recipe, a bad
value would crash-loop the Recipes tab on every visit. Parse time is the only place
a bad file can be stopped with a user-visible error.

## Platform behavior

| Platform | Send | Receive |
| --- | --- | --- |
| Android (Chrome) | ✅ system share sheet (Quick Share, Bluetooth, apps — offline-capable) | ✅ installed PWA via `file_handlers`; fallback: Import picker |
| iOS / iPadOS (Safari) | ✅ system sheet (AirDrop, Messages, Mail) | ❌ no `file_handlers` — AirDrop → Files → Settings → Import |
| macOS | ✅ sheet in Safari/Chrome (AirDrop) | ✅ installed Chromium PWA; Safari "Add to Dock" → Import picker |
| Windows / Linux | ✅ Chrome/Edge share dialog | ✅ installed Chromium PWA; fallback: Import picker |
| Firefox (any OS) | ❌ no file share → automatic download fallback | Import picker |

## Deferred

- **Manifest `share_target`** (Android: "Share to Kukito" straight from any app's
  share sheet) — requires intercepting a POST from the OS, which means migrating
  the service worker from `generateSW` to `injectManifest` with a custom worker.
  Deferred as a separable chunk; the picker/file-handler paths cover receiving
  today.

## Implementation map

- `src/services/recipeShare.ts` — payload build/parse, `isRecipeShareFile` sniff,
  `shareRecipe`, `addSharedRecipeToCollection`
- `src/components/recipes/RecipeShareModal.tsx` — receive preview + Add
- `src/App.tsx` — `handleRecipeShareFile`, `launchQueue` consumer effect (guarded
  against StrictMode double-registration), share/add handlers and toasts
- `src/components/recipes/RecipeCard.tsx` / `RecipeDetailModal.tsx` — Share actions
- `src/components/settings/ExportImportSection.tsx` — picker sniff → recipe-share
  routing (envelopes unchanged)
- `vite.config.ts` — manifest `file_handlers`
