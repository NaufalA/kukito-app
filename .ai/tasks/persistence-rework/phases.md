# Execution Plan — Data Persistence Rework

## How to use this plan

- **One phase per session/commit.** Stop at the end of a phase; do not start the next
  one in the same session.
- Every phase must end with `npm run build` passing (and `npm run test:storage` once
  the harness exists). A phase that cannot be finished should be split, not forced.
- Phases are ordered **XS → M by effort**, constrained only where a hard dependency
  exists. There is no L phase; the largest work is already split.
- Do not combine phases. The point of this plan is to keep each change reviewable and
  to stay inside one session.

### Effort legend

| Tag | Meaning | Rough budget |
|---|---|---|
| XS | 1–3 files, mechanical, no behavior change | well under one session |
| S | one subsystem, ≤6 files, contained behavior | one session |
| M | one subsystem, 6–12 files, design judgment | one session, possibly two |

### Definition of done (every phase)

1. `npm run build` passes.
2. `npm run test:storage` passes once it exists (from Phase 4).
3. The affected flow is checked in `npm run dev`.
4. No unrelated files changed; one scoped commit.

## Ordering rationale

- **Small, independent wins first** (Phases 1–3): chat cap, key/interface scaffolding,
  and the Gemini header change. None of them require the storage swap.
- **Test the IndexedDB adapter before using it** (Phase 4): the harness lands before
  the app depends on IDB.
- **Facade before migration** (Phases 5–7): the app keeps working through the facade
  while the adapter is swapped underneath.
- **Credentials before migration** (Phase 6): splitting the key on localStorage first
  means the IndexedDB migration just copies a separate key instead of having to
  understand `UserSettings` internals.
- **Migration is its own phase** (Phase 7): it is the behavior flip and the riskiest
  step.
- **Reset/import and resilience afterwards** (Phases 8–9): they depend on the facade
  and the migration being in place.

## Cross-task ordering (with `ui-layout-enhancement`)

Both tasks touch `UserSettings` and the workspace layout key:

- If UI Phase 16 (workspace persistence) lands **before** Phase 7 here, the migration
  must copy `kukito_workspace_v1` → `workspace` (it is in the migration list).
- If Phase 7 lands **before** UI Phase 16, the workspace is written straight to
  IndexedDB through `storageService`; nothing to migrate.
- Phase 6 here removes `geminiApiKey` from `UserSettings`; UI Phase 10 rewrites the
  settings defaults for `theme`. **Do not run them in the same session.** Whichever
  lands second must merge the defaults object, not replace it.

## Phase table

| # | Phase | Effort | Depends on | Approx. files |
|---|---|---|---|---|
| 1 | Chat history cap | XS | — | 2 |
| 2 | Storage keys + adapter interface + localStorage adapter | XS | — | 3 |
| 3 | Gemini transport hardening (`x-goog-api-key`) | XS | — | 1 |
| 4 | IndexedDB adapter + `fake-indexeddb` harness | S | 2 | 3 |
| 5 | Facade over cache + write queue (still localStorage) | M | 2, 4 | 3 |
| 6 | Credentials split (key out of `UserSettings`) | M | 5 | 6 |
| 7 | Boot + migration to IndexedDB | M | 4, 5, 6 | 5 |
| 8 | Reset + atomic import | S | 7 | 4 |
| 9 | Resilience polish | S | 7 | 3 |

---

## Phase 1 — Chat history cap (XS)

**Goal:** stop unbounded chat growth before the storage swap.

**Scope**
- Export `CHAT_HISTORY_LIMIT = 200` from `storage.ts`.
- `setChatHistory` keeps the welcome message (first record) plus the most recent 199.
- `App.tsx` `updateChat` applies the same cap so the in-memory list matches what a
  reload will show.

**Acceptance**
- Sending > 200 messages persists 200 records.
- The welcome message survives.
- Reload shows exactly what the session showed.

**Do not:** change the chat UI or message shape.

---

## Phase 2 — Storage keys + adapter interface + localStorage adapter (XS)

**Goal:** introduce the seam without changing behavior.

**Scope**
- `src/services/storage/keys.ts`: `StoreKey` union (`ingredients`, `equipment`,
  `recipes`, `chat`, `settings`, `deductions`, `credentials`, `workspace`, `meta`)
  and the legacy localStorage key mapping.
- `src/services/storage/adapter.ts`: `StorageAdapter` interface (`open`, `get`, `set`,
  `setMany`, `remove`, `clear`).
- `src/services/storage/localStorageAdapter.ts`: implementation over the existing
  `kukito_*_v1` keys; `meta` stored as `kukito_meta_v1`.

**Acceptance**
- `npm run build` passes.
- Nothing imports the new modules yet; the app is byte-for-byte behaviorally
  unchanged.

---

## Phase 3 — Gemini transport hardening (XS)

**Goal:** stop leaking the API key in a URL.

**Scope**
- `gemini.ts` `listGeminiModels`: send `headers: { 'x-goog-api-key': apiKey }` and
  drop `?key=…` from the endpoint.

**Acceptance**
- Settings loads the model list with a valid key.
- Network tab shows the key in the header, never in the query string.
- The `@google/genai` SDK call path is untouched.

---

## Phase 4 — IndexedDB adapter + `fake-indexeddb` harness (S)

**Goal:** a tested IDB adapter that the app does not use yet.

**Scope**
- `src/services/storage/idbAdapter.ts`: database `kukito` v1, object store `kv`
  (out-of-line keys), `setMany` in one transaction, `onblocked` handling.
- `package.json`: `fake-indexeddb` devDependency and `test:storage` script.
- `scripts/storage-harness.ts`: `fake-indexeddb/auto`, an in-memory `localStorage`
  shim installed **before** a dynamic `await import()` of the modules, then the
  cases:
  1. open + get/set round-trip;
  2. `setMany` writes all keys or none;
  3. `remove` and `clear`;
  4. adapter selection falls back when `indexedDB.open` throws;
  5. write ordering and `whenIdle()` (facade cases added in Phase 5).

**Runner note:** bundle with the esbuild already present through Vite
(`esbuild scripts/storage-harness.ts --bundle --platform=node --format=esm | node`).
If relying on transitive esbuild feels fragile, add `tsx` explicitly — that is a
second devDependency and needs a decision.

**Acceptance**
- `npm run test:storage` passes.
- `npm run build` is unaffected.
- The adapter is not wired into `storageService` yet.

---

## Phase 5 — Facade over cache + write queue (M)

**Goal:** replace the `storage.ts` internals with a cache + queue while keeping every
call site identical.

**Scope**
- `src/services/storage/index.ts`: facade with the existing method names, synchronous
  reads from a hydrated cache, ordered per-key write queue, `whenIdle()`,
  `onWriteError()`.
- `src/services/storage.ts`: re-export the facade and keep `ONBOARDING_STAPLES` /
  `ONBOARDING_EQUIPMENT` (move them to `onboardingData.ts` if that is cleaner).
- For this phase the facade hydrates **synchronously** from the localStorage adapter;
  no async boot yet.

**Acceptance**
- Every screen behaves exactly as before.
- `exportAllData()` / `applyImport()` remain synchronous.
- Harness covers queue ordering and error propagation.
- `npm run build` + `npm run test:storage` pass.

**Do not:** switch the adapter to IndexedDB in this phase.

---

## Phase 6 — Credentials split (M)

**Goal:** the Gemini key leaves `UserSettings`, still persisted, no re-entry.

**Scope**
- `types/index.ts`: remove `geminiApiKey` from `UserSettings`; add
  `Credentials { geminiApiKey: string }`.
- Facade: `getApiKey()` / `setApiKey()` backed by the `credentials` key.
- Lazy move on first read: if the stored settings record still contains
  `geminiApiKey`, copy it to `credentials` and rewrite settings without it.
- `App.tsx`: own `apiKey` state; pass it to `ChatInterface` and Settings; call
  `initiateGemini(apiKey)` after boot.
- `SettingsView` + `OnboardingModal`: save through the credentials path.
- Export already excludes settings; confirm the envelope has no key.

**Acceptance**
- A previously saved key still works after the change (no re-entry).
- Reload keeps the key.
- Export files contain no key.
- The stored settings record no longer contains `geminiApiKey`.

**Split point if it overruns:** 6a types + facade + App read path; 6b Settings/
Onboarding write path.

---

## Phase 7 — Boot + migration to IndexedDB (M)

**Goal:** the behavior flip. This is the riskiest phase; do it alone.

**Scope**
- `src/services/storage/migrate.ts`: read legacy keys (collections, settings,
  deductions, credentials, and `workspace` if present), validate shape, `setMany` in
  one transaction, write `meta.migratedAt`, then delete legacy keys.
- Facade `init()`: open IDB, fall back to the localStorage adapter on failure, run
  migration once, hydrate the cache. Memoized so StrictMode cannot double-run it.
- `main.tsx`: `await storageService.init()` before render.
- `index.html`: static loader inside `#root`.
- `BootError.tsx`: message + Retry on init failure.

**Acceptance**
- Seed all legacy keys → load → data appears, legacy keys removed, flag set.
- Reload → no second migration, no duplicates.
- One corrupt legacy key → skipped, migration completes.
- `indexedDB.open` blocked/throwing → app runs on localStorage with a notice.
- Init failure → `BootError`, not a blank screen.

**Do not:** combine with Phase 8 or 9.

---

## Phase 8 — Reset + atomic import (S)

**Goal:** reset and import are complete and all-or-nothing.

**Scope**
- `App.tsx` reset: `storageService.clear()` instead of `localStorage.clear()`.
- Facade `clear()`: clears the IDB store, the cache, legacy keys, and workspace.
- `applyImport` writes through `setMany` (single transaction); errors surface in the
  import preview instead of closing silently.
- `ExportImportSection`: render the error returned by the import path.

**Acceptance**
- Reset leaves no `kukito_*` keys and no IDB records; onboarding reopens.
- A forced quota error during import leaves the previous data intact and shows the
  message.
- Export → import round-trip still uses the v1 envelope.

---

## Phase 9 — Resilience polish (S)

**Goal:** reduce lost writes and make fallback visible.

**Scope**
- `visibilitychange` → `storageService.whenIdle()`.
- One-time "Limited storage mode" notice when the localStorage fallback is active.
- Optional: `BroadcastChannel('kukito')` cache refresh (only if cheap; multi-tab
  consistency is otherwise documented as out of scope).

**Acceptance**
- Hiding the tab flushes queued writes.
- Fallback mode shows the notice once per session.
- No behavior change in normal IDB mode.

---

## Explicit non-goals

- No backend, auth, or sync server.
- No WebCrypto key wrapping (documented as a possible later policy).
- No multi-tab merge/conflict resolution.
- No change to the v1 export envelope.
- No UI redesign; this task only changes where data lives.
