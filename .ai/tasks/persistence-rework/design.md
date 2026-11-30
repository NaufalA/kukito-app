# Feature: Data Persistence Rework

## Objective

Replace `localStorage` with an IndexedDB-backed storage layer that is async-safe,
survives quota pressure, keeps the offline-first/no-backend architecture, and moves
the Gemini API key into its own store so it can be hardened independently.

## Current Behavior (verified)

`src/services/storage.ts` is the only persistence layer:

| Key | Data |
|---|---|
| `kukito_ingredients_v1` | `Ingredient[]` |
| `kukito_equipment_v1` | `Equipment[]` |
| `kukito_recipes_v1` | `Recipe[]` |
| `kukito_chat_v1` | `ChatMessage[]` |
| `kukito_settings_v1` | `UserSettings` (contains `geminiApiKey` in plaintext) |
| `kukito_deductions_v1` | `DeductionRecord[]` (capped at 30) |

- Every getter is synchronous and calls `JSON.parse` without a guard; corrupt data
  throws during render.
- `App.tsx:65-83` loads all collections in one mount effect.
- `App.tsx:36` reads settings in a `useState` initializer.
- `export.ts:17-28` builds the export envelope **synchronously** from the service;
  `applyImport` (`export.ts:98-121`) also reads synchronously.
- `App.tsx:538` resets with `localStorage.clear()`.
- `listGeminiModels` (`gemini.ts:15`) puts the API key in the URL query string.
- Chat history is unbounded.

## Desired Behavior

- Data lives in IndexedDB (`kukito` database, object store `kv` + `meta`).
- First launch after the upgrade migrates existing localStorage data exactly once.
- Boot waits for storage to be ready; the app never renders with an empty cache.
- The `storageService` API keeps its method names. Reads stay synchronous against a
  hydrated in-memory cache; writes are queued and observable.
- Export/import keeps the v1 envelope and stays synchronous.
- Reset clears IndexedDB, legacy keys, and workspace layout.
- If IndexedDB is unavailable, the app falls back to localStorage and says so.
- The API key is stored under `credentials`, not inside `UserSettings`, and is sent
  via header instead of query string.

## Constraints

- No backend, no auth, no new runtime dependency for IndexedDB.
- Offline-first: the app must work with the network down and after a cold start.
- Export/import contract (`docs/data-export-import.md`) must not change.
- `npm run build` is the only automated validation.
- The Gemini SDK (`@google/genai`) keeps its own request handling; only the raw
  `fetch` in `listGeminiModels` changes.
- Existing task artifacts and docs describe the v1 envelope; they stay valid.

## Why IndexedDB (and why not the alternatives)

| Option | Verdict |
|---|---|
| **localStorage** | ~5 MB quota, synchronous, string-only, no transactions, plaintext alongside the API key. Current pain. |
| **IndexedDB** | 10%+ of disk in Chromium/Firefox, transactional, structured data, async. Broad support including Safari. **Chosen.** |
| **Storage Buckets API** | Chromium-only, designed for isolating storage per bucket; no structured queries or transactional collections. Would make the app Chromium-exclusive. Not suitable. |
| **OPFS** | File-oriented; would require serializing collections into files and building indexes. No benefit over IDB for this data. |
| **Backend + DB** | Only option that removes the API key from the client, but adds hosting, auth, sync/conflict resolution, and breaks offline-first. Out of scope; the adapter boundary keeps it possible later. |

## Architecture / Flow

```
main.tsx
  await storageService.init()      // open DB → migrate → hydrate cache
  createRoot(...).render(<App/>)

storageService (facade, sync reads)
  ├─ cache: Map<StoreKey, unknown>       // hydrated at init
  ├─ writeQueue: Map<StoreKey, Promise>  // ordered per key
  ├─ adapter: StorageAdapter             // IDB, or localStorage fallback
  └─ errorListeners                      // quota / blocked → toast

src/services/storage/
  adapter.ts             // interface + StoreKey union
  idbAdapter.ts          // raw IndexedDB, no dependency
  localStorageAdapter.ts // fallback with the same interface
  migrate.ts             // legacy → IDB, one-shot
  keys.ts                // key constants shared by adapters and migration
  index.ts               // facade (re-exported by src/services/storage.ts)
```

### Adapter interface

```ts
export type StoreKey =
  | 'ingredients' | 'equipment' | 'recipes' | 'chat'
  | 'settings' | 'deductions' | 'credentials' | 'workspace' | 'meta';

export interface StorageAdapter {
  open(): Promise<void>;
  get<T>(key: StoreKey): Promise<T | null>;
  set<T>(key: StoreKey, value: T): Promise<void>;
  remove(key: StoreKey): Promise<void>;
  clear(): Promise<void>;
  /** Write several keys in one transaction where supported. */
  setMany(entries: [StoreKey, unknown][]): Promise<void>;
}
```

- `idbAdapter`: database `kukito`, version `1`, object store `kv` (out-of-line keys,
  `put(value, key)`). No indexes are needed.
- `setMany` uses a single read-write transaction; the localStorage fallback
  implements it as a loop (documented as non-atomic).

### Facade

```ts
interface StorageService {
  init(): Promise<void>;                 // idempotent (memoized promise)
  getIngredients(): Ingredient[];        // sync from cache
  setIngredients(items: Ingredient[]): void;
  // … same shape for equipment, recipes, chat, settings, deductions
  getApiKey(): string;
  setApiKey(key: string): void;
  getWorkspace(): PersistedWorkspace | null;
  setWorkspace(w: PersistedWorkspace): void;
  applyImport(data: ImportedData): Promise<void>; // atomic replace
  whenIdle(): Promise<void>;
  onWriteError(cb: (err: Error) => void): () => void;
  clear(): Promise<void>;
}
```

- Setters update the cache immediately (so React state and any synchronous reader
  stay consistent) and enqueue an ordered write per key:

```ts
function write(key: StoreKey, value: unknown) {
  cache.set(key, value);
  const prev = queue.get(key) ?? Promise.resolve();
  const next = prev
    .then(() => adapter.set(key, value))
    .catch((err) => notifyWriteError(err));
  queue.set(key, next);
}
```

- `whenIdle()` awaits all queued writes (used by `clear`, import, and
  `visibilitychange`).
- `init()` is idempotent so React StrictMode's double mount cannot open the DB twice.

### Boot

- `main.tsx` awaits `init()` before rendering. `index.html` keeps a static loader in
  `#root` (brand mark + "Preparing your kitchen…") that is replaced on first render.
- If `init()` rejects, render `BootError` with the message and a Retry button — never
  a blank screen.
- After init, `App` reads settings and calls `initiateGemini(apiKey)` as today.

### Migration

Triggered inside `init()` when `meta.migratedAt` is absent:

1. For each legacy key: `localStorage.getItem` → `JSON.parse` in `try/catch`.
   - Collections must be arrays; `settings` must be an object. Invalid records are
     skipped (not fatal).
2. Copy the `credentials` key as-is. The key was split out of `settings` on
   localStorage in Phase 6, so migration does not need to understand
   `UserSettings` internals.
3. `adapter.setMany([...])` in one transaction, then write `meta.migratedAt`.
4. Only after the transaction resolves, remove the legacy keys.
5. If the transaction fails: keep localStorage intact, do **not** set the flag, and
   surface the error. The next launch retries.

Migration is one-way. Downgrading to a pre-IDB build after migration shows an empty
app; this is documented in the task and in `docs/` during the knowledge update.

### Fallback

If `indexedDB.open` fails or is blocked (private mode, hardened browser), `init()`
switches to `localStorageAdapter`, skips migration (data is already there), and
emits a one-time notice: "Limited storage mode — data may be cleared by your
browser." The app remains fully functional.

### Cross-tab consistency

- IndexedDB writes are visible to other tabs, but each tab's in-memory cache is not.
- v1 assumption: single tab. Documented.
- Optional Phase 9: a `BroadcastChannel('kukito')` message after each write, and
  listeners refresh the affected cache key. Not required for correctness of a single
  tab.

### Chat growth

`setChatHistory` caps persisted messages at 200, preserving the first welcome message
and the most recent 199. The in-memory list is capped the same way so reloads match.

## Credentials split (Phase 6)

**This is a storage-location change, not a session-policy change.** The key remains
persisted in IndexedDB and is read at boot, so the user enters it once and never
again unless they clear data or change it. Session-only re-entry is a *different*
policy, listed under "Security reality" as a possible later choice.

- `UserSettings` loses `geminiApiKey`; it keeps `geminiModel`,
  `hasCompletedOnboarding`, `theme`.
- New `Credentials { geminiApiKey: string }` stored under `credentials`.
- `App.tsx` owns `const [apiKey, setApiKey] = useState('')`, hydrated at boot.
- `SettingsView` receives `apiKey` + `onSaveApiKey` instead of reading
  `settings.geminiApiKey`.
- `OnboardingModal.onComplete(..., newApiKey)` writes through the same path.
- Migration moves the existing key and removes it from the settings record.
- Export already excludes settings (`docs/data-export-import.md`), so the envelope is
  unaffected and credentials are never exported.
- `listGeminiModels` switches to `headers: { 'x-goog-api-key': apiKey }`.

### Security reality (must be stated in docs)

- Any client-side key is readable by injected script. IndexedDB, localStorage,
  sessionStorage, and module memory are all equally exposed to XSS.
- Splitting the key out of settings prevents accidental export/logging and makes a
  later policy change (session-only, WebCrypto-wrapped, server proxy) a one-file edit.
- A WebCrypto non-extractable key raises the bar against offline inspection of the
  database but does not stop XSS from asking the app to decrypt.
- The only complete fix is a server proxy with authentication — explicitly deferred.

## Error Handling

| Failure | Behavior |
|---|---|
| `JSON.parse` failure on a legacy key | Skip that key, log, continue migration |
| Migration transaction failure | Keep localStorage, no flag, show error, retry next launch |
| IndexedDB unavailable | Fall back to localStorage adapter + one-time notice |
| Quota exceeded on write | Keep in-memory state, notify listeners → toast; next write retries |
| `onblocked` during upgrade | Wait and retry; if it persists, fall back |
| Boot failure | `BootError` screen with Retry |
| Corrupt record in IDB | Getter returns the default for that key, logs in dev |
| `localStorage.clear()` in reset | Replaced by `storageService.clear()` (IDB + legacy + workspace) |

## Data / Database Changes

- New IndexedDB database `kukito` v1, store `kv`.
- Keys: `ingredients`, `equipment`, `recipes`, `chat`, `settings`, `deductions`,
  `credentials`, `workspace`, `meta`.
- `UserSettings` type change (remove `geminiApiKey`).
- New `Credentials` type.
- `kukito_workspace_v1` (from the UI task) moves into the `workspace` key.
- Export envelope unchanged.

## Files

### Create

- `src/services/storage/keys.ts`
- `src/services/storage/adapter.ts`
- `src/services/storage/idbAdapter.ts`
- `src/services/storage/localStorageAdapter.ts`
- `src/services/storage/migrate.ts`
- `src/services/storage/index.ts` — facade
- `src/components/common/BootError.tsx`
- `scripts/storage-harness.ts` — Node harness (fake-indexeddb + localStorage shim)

### Modify

- `package.json` — `fake-indexeddb` devDependency + `test:storage` script

- `src/services/storage.ts` — keep `ONBOARDING_STAPLES` / `ONBOARDING_EQUIPMENT`
  exports, re-export the new facade (or move the constants to `onboardingData.ts` and
  update imports)
- `src/main.tsx` — await init, render `BootError` on failure
- `index.html` — static loader inside `#root`
- `src/App.tsx` — API key state, `storageService.clear()`, import path
- `src/components/settings/SettingsView.tsx` — `apiKey` props
- `src/components/onboarding/OnboardingModal.tsx` — only if the completion signature
  changes (it should not)
- `src/types/index.ts` — `UserSettings`, `Credentials`
- `src/services/gemini.ts` — `x-goog-api-key` header
- `src/services/export.ts` — optional: route replace-import through
  `storageService.applyImport`

## Implementation

Execution is split into 9 independently shippable phases, ordered XS → M and
constrained only by hard dependencies. The ordered checklist, per-phase file lists,
acceptance criteria and stop points live in `phases.md`; this section maps the
subsystems to that order.

| Phase group | Phases | Subsystem | Design reference |
|---|---|---|---|
| Independent wins | 1–3 | chat cap, keys/interface, Gemini header | Architecture / Flow, Credentials split |
| Adapter | 4 | IndexedDB adapter + `fake-indexeddb` harness | Architecture / Flow |
| Facade | 5 | cache + write queue, still localStorage-backed | Architecture / Flow |
| Credentials | 6 | key out of `UserSettings` | Credentials split |
| Migration | 7 | boot + one-shot IndexedDB migration | Architecture / Flow, Data / Database Changes |
| Hardening | 8–9 | reset/atomic import, resilience | Error Handling |

Rules carried from the design:

- The adapter is tested before the app depends on it (Phase 4 before Phase 7).
- The facade keeps every existing method name and synchronous read (Phase 5).
- Credentials are split on localStorage before the IndexedDB migration (Phase 6
  before Phase 7), so the migration only copies keys.
- Migration is done alone; reset/import and resilience follow (Phases 8–9).
- No phase may end without `npm run build` passing (and `npm run test:storage` from
  Phase 4).

## Testing

No test runner exists. Plan:

1. `npm run build` per phase.
2. Manual migration test: seed all six localStorage keys with representative data
   (including a corrupt key), load the app, verify data appears and legacy keys are
   removed.
3. Reload with IndexedDB already migrated: no duplicate data, no re-migration.
4. Quota/error path: stub `adapter.set` to reject in dev and confirm the toast.
5. Export → import round-trip after migration; envelope unchanged.
6. Private/incognito: confirm fallback notice and functional app.
7. Reset: confirm IDB, legacy keys, and workspace are cleared.
8. Automated adapter harness (approved): `fake-indexeddb` +
   `scripts/storage-harness.ts`, run via `npm run test:storage`.

### Automated harness

The project has no test runner, so the harness stays a plain Node script rather than
introducing a framework:

- `fake-indexeddb/auto` installs `indexedDB`/`IDBKeyRange` globals.
- Node has no `localStorage`, so the harness installs a small in-memory shim
  **before** importing the storage modules (use dynamic `await import()` after the
  globals are set — static imports hoist and would run too early).
- The TS sources use extensionless imports, so bundle once with esbuild (already
  present through Vite) and run the bundle:
  `esbuild scripts/storage-harness.ts --bundle --platform=node --format=esm | node`.
  If relying on a transitive esbuild feels fragile, add `tsx` explicitly — ask
  before adding a second devDependency.
- Cases:
  1. fresh DB → `init()` is a no-op and defaults are correct;
  2. seed all six legacy keys → migration copies them and removes the legacy keys;
  3. corrupt legacy JSON → that key is skipped, migration still completes;
  4. `init()` called twice → one migration, no duplicate writes;
  5. write queue preserves per-key ordering and `whenIdle()` resolves;
  6. quota rejection propagates to `onWriteError` without losing the cached value;
  7. `clear()` empties the DB and the cache;
  8. adapter selection falls back to localStorage when `indexedDB.open` throws.

## Edge Cases

- Two tabs open during upgrade → `onblocked` handling.
- A write queued when the tab closes → best-effort; `whenIdle()` on
  `visibilitychange` reduces loss.
- Legacy key present but empty/`null` → treat as absent.
- Settings record without `theme` → defaults merge (shared with the UI task).
- Migration runs before onboarding; an empty install must not create data.
- Import while a write is queued → `applyImport` awaits `whenIdle()` first.
- Safari private mode quota is tiny → writes may fail; in-memory state still works
  for the session.

## Open Questions

None. Confirmed with the user on 2026-11-27:

- `UserSettings.geminiApiKey` is removed; the key moves to a persisted `credentials`
  store (no re-entry).
- `fake-indexeddb` is added as a devDependency with a `test:storage` harness.
- Multi-tab consistency is out of scope for v1 and documented as single-tab.

## Implementation Notes

- Do not make getters async. `exportAllData()` and `applyImport()` are synchronous
  today; keeping reads sync against a hydrated cache avoids rewriting those flows and
  all of `App.tsx`.
- `init()` must be memoized; StrictMode mounts effects twice in dev.
- Never log the API key; never include it in error messages.
- Keep the v1 export envelope byte-compatible.
- The UI task writes workspace layout through `storageService`, so moving it to
  IndexedDB is a key change, not a call-site change.
