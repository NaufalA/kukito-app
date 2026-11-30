# Data Persistence Rework

## Objective

Replace `localStorage` with an IndexedDB-backed storage layer that is async-safe,
survives quota pressure better, keeps the offline-first/no-backend architecture, and
separates the Gemini API key from ordinary settings so it can be hardened
independently later.

## Status

REPLANNED (2026-11-30). Execution is split into 9 independently shippable phases
ordered **XS → M** (see `phases.md`); the previous three-phase grouping was too
coarse. Independent of `.ai/tasks/ui-layout-enhancement/`, but that task's workspace
layout key moves here.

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

## Phases

One phase per session/commit; stop at the end of each. Full scope, file lists and
acceptance criteria live in `phases.md`.

| # | Phase | Effort | Deps |
|---|---|---|---|
| 1 | Chat history cap | XS | — |
| 2 | Storage keys + adapter interface + localStorage adapter | XS | — |
| 3 | Gemini transport hardening (`x-goog-api-key`) | XS | — |
| 4 | IndexedDB adapter + `fake-indexeddb` harness | S | 2 |
| 5 | Facade over cache + write queue (still localStorage) | M | 2, 4 |
| 6 | Credentials split (key out of `UserSettings`) | M | 5 |
| 7 | Boot + migration to IndexedDB | M | 4, 5, 6 |
| 8 | Reset + atomic import | S | 7 |
| 9 | Resilience polish | S | 7 |

No phase is rated L. Cross-task ordering with `ui-layout-enhancement` (workspace key,
`UserSettings` defaults) is covered at the top of `phases.md`.

## Artifacts

- `phases.md` — ordered execution plan (scope, files, acceptance, stop points)
- `design.md` — full technical design (adapter, facade, migration, credentials)
- Related: `.ai/tasks/ui-layout-enhancement/` — workspace layout key moves here

## Next Step

Implement **Phase 1 (chat history cap)** only, commit it, and stop. Then Phase 2.
