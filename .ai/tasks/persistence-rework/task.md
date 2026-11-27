# Data Persistence Rework

## Objective

Replace `localStorage` with an IndexedDB-backed storage layer that is async-safe,
survives quota pressure better, keeps the offline-first/no-backend architecture, and
separates the Gemini API key from ordinary settings so it can be hardened
independently later.

## Status

DESIGN_READY — direction and open questions confirmed (2026-11-27); awaiting
implementation go-ahead. Independent of `.ai/tasks/ui-layout-enhancement/`, but that
task's workspace layout key moves here.

## Decisions (confirmed with user, 2026-11-27)

- **Direction:** IndexedDB local-first. No backend in this task.
- **API key:** remains client-side; IndexedDB is *not* a security boundary against
  XSS. The design isolates the key behind its own store so a later decision
  (session-only, WebCrypto-wrapped, or server proxy) is contained.
- **API key persistence:** the key stays stored across sessions and is read at boot —
  **no re-entry**. Only its storage location changes (separate `credentials` store
  instead of inside `UserSettings`).
- **Harness:** add `fake-indexeddb` as a devDependency for an automated adapter
  harness.
- **Multi-tab consistency:** out of scope for v1; documented as single-tab.

## Requirements

- [ ] All app data stored in IndexedDB behind an async adapter
- [ ] One-time, validated migration from the six `kukito_*_v1` localStorage keys
- [ ] Boot waits for storage init; no blank screen and no flash of empty state
- [ ] Existing `storageService` method names preserved (sync reads from a hydrated
      in-memory cache) so UI call sites change minimally
- [ ] Export/import v1 envelope unchanged (`docs/data-export-import.md`)
- [ ] Reset clears IndexedDB, legacy keys, and workspace layout
- [ ] Write failures (quota, blocked, private mode) are observable, not silent
- [ ] Graceful fallback to localStorage when IndexedDB is unavailable
- [ ] API key moved out of `UserSettings` into a dedicated credentials store, still
      persisted across sessions (no re-entry)
- [ ] `listGeminiModels` stops putting the key in the URL query string
- [ ] `fake-indexeddb` adapter harness runnable via `npm run test:storage`

## Artifacts

- `design.md`

## Next Step

Implement Phase 1 (adapter, facade, migration, boot) and validate with
`npm run test:storage` + `npm run build`; then Phase 2 (credentials split).
