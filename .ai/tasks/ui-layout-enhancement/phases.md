# Execution Plan — UI Layout Enhancement

## How to use this plan

- **One phase per session/commit.** Stop at the end of a phase; do not start the next
  one in the same session.
- Every phase must end with `npm run build` passing and the app usable. A phase that
  cannot be finished should be split, not forced through.
- Phases are ordered **XS → M by effort**, constrained only where a hard dependency
  exists. The dependency column is the only reason a larger phase appears early.
- Do not bundle phases to "save time". The previous attempt failed because the whole
  feature was treated as one unit.

### Effort legend

| Tag | Meaning | Rough session budget |
|---|---|---|
| XS | 1–3 files, mechanical, no cross-cutting concern | well under one session |
| S | one subsystem, ≤6 files, contained behavior | one session |
| M | one subsystem, 6–12 files, some design judgment | one session, possibly two |
| L | cross-cutting or new interaction model | must be split (sub-phases provided) |

### Definition of done (every phase)

1. `npm run build` passes.
2. The affected flow is manually checked in `npm run dev` (and `npm run preview` when
   the phase touches the manifest/PWA).
3. No unrelated files changed.
4. One commit with a scoped message.

## Ordering rationale

- **Independent quick wins first** (Phases 1–4): small, low-risk, immediately visible,
  and they prove the workflow without touching architecture.
- **Shell before theme** (Phase 5): theme migration should run against final markup.
- **Theme foundation before migrations** (Phase 6): components must not be migrated
  twice.
- **Light theme last within the theme group** (Phase 10): flipping the default with
  partially migrated components would create a long tail of visual bugs.
- **Cooking guide before workspace** (Phases 11–12): the workspace needs
  `CookingGuideContent` as a dockable surface.
- **Surface extraction before workspace** (Phase 13): panes cannot host detail/editor
  surfaces while those are `fixed inset-0` modals.
- **Workspace last** (Phases 14–16): largest and most cross-cutting, split into
  foundation → panes/routing → resize/persistence.

## Phase table

| # | Phase | Effort | Depends on | Approx. files |
|---|---|---|---|---|
| 1 | Version tag in Settings | XS | — | 4 |
| 2 | Chrome cleanup (gear, AI CTA, AI badge) | XS | — | 2 |
| 3 | Pantry filter chips + `no-scrollbar` | XS | — | 2 |
| 4 | Manifest orientation + viewport + input sizing | S | — | ~10 |
| 5 | App shell + chat composer fix | S | — | 4 |
| 6 | Theme foundation (tokens, dark parity) | S | 5 | 3 |
| 7 | Theme migration A: shell + pantry + equipment | M | 6 | 8 |
| 8 | Theme migration B: recipes + modals | M | 6 | 6 |
| 9 | Theme migration C: AI + settings + onboarding | M | 6 | 6 |
| 10 | Light palette + system default + Appearance | M | 7–9 | 6 |
| 11 | Cooking guide: `ListSteps` extraction + setting field | S | 8, 10 | 4 |
| 12a | Cooking guide: `PagedSteps` + renderer map | M | 11 | 3 |
| 12b | Cooking guide: quick switcher + Settings + default rule | S | 12a | 4 |
| 13a | Extract `RecipeDetailContent` | S | 8, 10 | 2 |
| 13b | Extract `RecipeEditorContent` | S | 8, 10 | 2 |
| 14 | Workspace foundation (state, single-pane host) | M | 5, 12b, 13b | ~7 |
| 15a | Pane chrome + tab routing | M | 14 | ~5 |
| 15b | Dock detail/editor/guide + narrow fallback | M | 15a | ~3 |
| 16 | Resize + layout persistence | M | 15a | ~4 |
| 17a | Wide max-width, card responsiveness & header theme toggle | M | 16 | ~8 |
| 17b | Standalone cooking-guide panes, paged CTA & timer end alert | M | 16 | ~6 |

Phases 12, 13, 15 and 17 are split at natural seams; do not merge the halves.

---

## Phase 1 — Version tag in Settings (XS)

**Goal:** Settings shows the release version and build time.

**Scope**
- `vite.config.ts`: `define` `__APP_VERSION__` (from `package.json`) and
  `__BUILD_TIME__` (ISO at config evaluation). Use the JSON import or
  `readFileSync(resolve(process.cwd(), 'package.json'))` — **not**
  `new URL(..., import.meta.url)`.
- `src/env.d.ts`: declare both globals.
- `src/components/settings/AboutSection.tsx`: muted footer, `<time dateTime>`.
- `SettingsView`: render it last, below the Danger Zone.

**Acceptance**
- `npm run build && npm run preview` shows `Kukito! v0.2.0` and the build time.
- Reloading does not change the timestamp.
- Dev mode shows "Development build".

**Do not:** hardcode a version string, or read `package.json` at runtime.

---

## Phase 2 — Chrome cleanup (XS)

**Goal:** one navigation entry point per destination.

**Scope**
- `Header.tsx`: remove the settings gear button, the `onOpenSettings` prop, the "AI"
  badge span, and the now-unused `Sparkles` import.
- `App.tsx`: drop the `onOpenSettings` prop; remove the Recipes "Ask AI Chef" button.
- Keep the chat's "Connect Gemini Key" button — it is a contextual action, not a
  navigation duplicate.

**Acceptance**
- Settings reachable only from the bottom nav.
- AI Chef reachable only from the bottom nav.
- No "AI" badge next to the title.
- "Connect Gemini Key" still opens Settings.

---

## Phase 3 — Pantry filter chips + `no-scrollbar` (XS)

**Goal:** no horizontal scrolling in the pantry filter.

**Scope**
- `CategoryFilter.tsx`: `flex flex-wrap gap-2`, remove `overflow-x-auto` and
  `no-scrollbar`; add the missing `other` category.
- `index.css`: define a real `@utility no-scrollbar` (Tailwind v4) for
  `QuickPrompts`, which keeps horizontal scrolling by design.

**Acceptance**
- At 320px and 430px there is no horizontal scrollbar in the filter.
- All nine categories, including `other`, are reachable.
- QuickPrompts still scrolls horizontally with no visible scrollbar.

---

## Phase 4 — Manifest + viewport + input sizing (S)

**Goal:** the installed PWA can rotate and the page can zoom without iOS focus-zoom.

**Scope**
- `vite.config.ts`: manifest `orientation: 'portrait'` → `'any'`.
- `index.html`: viewport without `maximum-scale` / `user-scalable`.
- Raise every `<input>`, `<select>`, `<textarea>` to a 16px effective font size
  (currently `text-xs`) in the form-bearing components; compensate density with
  padding, not smaller text.

**Acceptance**
- `npm run build` + reinstall the PWA: it rotates on a real device.
- Focusing an input on iOS does not auto-zoom.
- No layout regressions in the modals or chat composer.

**Risk:** the 16px change is the only visually noticeable part. If it becomes large,
split it into its own phase (4b) rather than rushing it.

---

## Phase 5 — App shell + chat composer fix (S)

**Goal:** remove the `100vh` arithmetic and keep the composer visible.

**Scope**
- `App.tsx`: root `flex h-dvh flex-col`, remove `min-h-screen`/`pb-20`; `main`
  becomes `flex-1 min-h-0 overflow-y-auto`.
- `BottomNav.tsx`: drop `fixed left-0 right-0`; become `shrink-0`; keep `safe-pb`.
- `ChatInterface.tsx`: `h-full min-h-0 flex flex-col`; toolbar/composer `shrink-0`;
  message list `flex-1 min-h-0 overflow-y-auto`; delete
  `h-[calc(100vh-140px)]`.
- `Toast.tsx`: offset `top-[calc(env(safe-area-inset-top,0px)+4.5rem)]`.

**Acceptance**
- Composer is visible at 375×667, 390×844 and 844×390.
- No nested double scrollbars.
- Bottom nav clears the safe area.
- Chat scrolling still auto-scrolls to the newest message.

---

## Phase 6 — Theme foundation (S)

**Goal:** tokens exist and Tailwind resolves them, with **zero visual change**.

**Scope**
- `src/styles/theme.css`: `@custom-variant dark`, `@theme inline` token mapping, and
  `:root` holding the **current dark values** for every token (temporary parity
  state).
- `index.css`: import the token file; move scrollbar colors to tokens; base body
  colors.
- `index.html`: remove `class="dark"` and hardcoded `bg-[#0b0f19] text-slate-100`;
  set `data-theme="dark"` for now.

**Acceptance**
- Visual output is unchanged (compare screenshots or eyeball each tab).
- `bg-surface`, `text-foreground`, `border-border` etc. compile.
- No component has been migrated yet; palette literals remain.

**Do not:** start replacing literals in this phase.

---

## Phase 7 — Theme migration A: shell + pantry + equipment (M)

**Files:** `Header`, `BottomNav`, `Toast`, `CategoryFilter`, `IngredientCard`,
`IngredientModal`, `EquipmentCard`, `EquipmentModal`.

**Acceptance**
- Those files contain no palette literals
  (`(slate|orange|emerald|red|amber|blue)-[0-9]{2,3}`).
- Dark visuals unchanged.
- `npm run build` passes.

---

## Phase 8 — Theme migration B: recipes + modals (M)

**Files:** `RecipeCard`, `RecipeDetailModal`, `RecipeModal`, `CookingGuideModal`,
`DeductionModal`, `RecipeShareModal`.

**Acceptance:** same as Phase 7 for this file set.

---

## Phase 9 — Theme migration C: AI + settings + onboarding (M)

**Files:** `ChatInterface`, `QuickPrompts`, `RecipeCardAi`, `SettingsView`,
`ExportImportSection`, `OnboardingModal`.

**Acceptance**
- Repo-wide check passes:
  `grep -rE '(slate|orange|emerald|red|amber|blue)-[0-9]{2,3}' src` returns nothing
  outside `theme.css`.
- `#0b0f19` appears only in `theme.css` / `index.html`.
- Dark visuals unchanged.

---

## Phase 10 — Light palette + system default + Appearance (M)

**Scope**
- `theme.css`: move dark values under `[data-theme="dark"]`, add the light
  beige/orange palette under `:root`.
- `index.html`: inline boot script resolving `system` via `matchMedia`.
- `App.tsx`: apply `data-theme` on change, listen to `matchMedia` only in system mode,
  update `<meta name="theme-color">`.
- `SettingsView` + `AppearanceSettings`: System / Light / Dark.
- `storageService.getSettings()`: merge defaults; validate `theme`.

**Acceptance**
- First launch follows OS in both directions.
- An explicit Light/Dark choice survives reload.
- No flash of the wrong theme.
- `theme-color` updates with the resolved theme.
- Contrast checked for `primary`/`primary-text` on the beige canvas.

---

## Phase 11 — Cooking guide: `ListSteps` extraction + setting field (S)

**Goal:** prepare the guide for multiple layouts without changing behavior.

**Scope**
- `types/index.ts`: `CookingGuideLayout = 'paged' | 'list'`;
  `UserSettings.cookingGuideLayout`.
- `storageService.getSettings()`: default `'list'` for now (the fresh-install rule
  arrives in 12b, once `paged` exists).
- Extract `ListSteps` from `CookingGuideModal` verbatim; `CookingGuideContent` owns
  `completedSteps` and `currentStep`.

**Acceptance**
- The guide behaves exactly as before.
- Build passes; no paged UI yet.

---

## Phase 12a — Cooking guide: `PagedSteps` (M)

**Scope**
- `PagedSteps`: scroll-snap track, `currentStep` from `scrollLeft / clientWidth`,
  prev/next, progress bar, "Mark done & next", last-page finish action, keyboard
  arrows, `aria-roledescription="carousel"`, `aria-live`, reduced motion.
- Renderer map in `CookingGuideContent`; switching modes preserves `completedSteps`
  and `currentStep` (list scrolls the active step into view).

**Acceptance**
- Paged flow completes end-to-end (finish → deduction).
- Long steps scroll inside the page, not the overlay.
- 0 steps → empty state + finish; 1 step → no arrows/dots.
- Timer survives page changes and mode switches.

---

## Phase 12b — Cooking guide: switcher + Settings + default rule (S)

**Scope**
- `CookingGuideLayoutMenu` in the guide header (icon + popover, not a blind cycle).
- Settings "Cooking Guide" section with both options.
- `getSettings()` rule: no settings record → `'paged'`; record without the field →
  `'list'`; unknown → `'list'`.

**Acceptance**
- Changing layout in either place persists and is reflected in the other.
- Fresh profile defaults to paged; a profile with an existing settings record
  defaults to list.

---

## Phase 13a — Extract `RecipeDetailContent` (S)

**Scope:** split `RecipeDetailModal` into content + modal shell; modal props unchanged.

**Acceptance:** identical behavior; build passes.

---

## Phase 13b — Extract `RecipeEditorContent` (S)

**Scope:** split `RecipeModal` into content + modal shell; modal props unchanged.

**Acceptance:** create/edit/update flows unchanged; build passes.

---

## Phase 14 — Workspace foundation (M)

**Goal:** route tabs through a workspace host with **no visible change**.

**Scope**
- `src/components/workspace/types.ts`, `useWorkspace.ts`, `Workspace.tsx`,
  `SurfaceHost.tsx`, `useMediaQuery.ts`.
- Extract `PantryView`, `EquipmentView`, `RecipesView` from `App.tsx`.
- One pane at all widths; no pin/resize controls yet.

**Acceptance**
- Every tab renders through `SurfaceHost`.
- Behavior identical at 375px and 1280px.
- `App.tsx` still owns all data state.

---

## Phase 15a — Pane chrome + tab routing (M)

**Scope**
- `Pane`, `PaneHeader` (title, pin, close), `Workspace` grid at `lg`.
- Bottom nav targets the active unpinned pane; pinning skips a pane; max 3 panes.

**Acceptance**
- Pin Pantry, pin Equipment, navigate to Recipes → three panes.
- Pinned panes are not replaced by navigation.
- Closing the last pane falls back to Pantry.

---

## Phase 15b — Dock detail/editor/guide + narrow fallback (M)

**Scope**
- Route recipe detail/editor/cooking guide into the focused pane at `lg`; keep the
  existing modals below `lg`.
- Hide pin controls below `lg`; render only the active pane.

**Acceptance**
- Recipe detail opens as a pane at 1280px and as a modal at 390px.
- Persisted 3-pane layout on a narrow window shows one pane, no pin controls.
- Deleting a recipe open in a pane falls back to the Recipes tab.

---

## Phase 16 — Resize + layout persistence (M)

**Scope**
- `ResizeHandle`: pointer drag, 320px clamp, keyboard arrows, ARIA separator.
- Persist `{ rootTab, pinned, widthPct }[]` + active index under
  `kukito_workspace_v1` (debounced); validate on restore, renormalize widths.

**Acceptance**
- Drag and keyboard resize work; reload restores layout.
- Corrupt payload → single Pantry pane.
- Only root tabs are restored (never editor/detail stacks).

---

## Phase 17a — Wide max-width, card responsiveness & header theme toggle (M)

**Goal:** make wide-screen proportions comfortable (~65–70%), eliminate squished cards/buttons when panes are pinned, and place a quick theme toggle in the top bar.

**Scope**
- `Workspace.tsx` + `Header.tsx`: cap wide-screen width to ~65–70% centered with a safe floor for multi-pane `320px` clamps:
  - 1 pane: `lg:w-[70%] lg:max-w-4xl lg:mx-auto`
  - 2–3 panes: `lg:w-[min(100%,max(70vw,980px))] lg:max-w-[1600px] lg:mx-auto`
  - Add subtle `lg:border-x lg:border-border/60` framing and match `Header`'s inner container width.
- Container-query breakpoints & card hardening (fixes squished cards when panes are pinned):
  - `RecipesView.tsx`: raise grid breakpoints to `grid-cols-1 @[42rem]:grid-cols-2 @[64rem]:grid-cols-3`.
  - `PantryView.tsx` & `EquipmentView.tsx`: raise grid breakpoints to `grid-cols-1 @[36rem]:grid-cols-2 @[56rem]:grid-cols-3`.
  - `CategoryFilter.tsx`: raise chip breakpoints to `grid-cols-2 @[34rem]:grid-cols-3 @[52rem]:grid-cols-4`.
  - `RecipeCard.tsx`: add `flex-wrap gap-2` to footer row, `flex-wrap` + `whitespace-nowrap` to action buttons, `min-w-0 truncate` on cuisine badge.
  - `IngredientCard.tsx`: add `shrink-0` to stepper controls and status badges (`Out`/`Low`) so they never crush at `320px`.
- `Header.tsx` + `App.tsx`: add a compact theme toggle button on the right side of the header (flips between resolved light/dark and persists via `onSaveSettings`, while Settings → Appearance keeps the full System/Light/Dark picker).

**Acceptance**
- At `1440×900` and `1920×1080`, wide content occupies ~65–70% centered (never stretched edge-to-edge).
- Pinning 1 or 2 panes keeps `RecipeCard`, `IngredientCard`, and `CategoryFilter` buttons unsquished with zero horizontal overflow at `1024px`, `1280px`, and `1440px`.
- Tapping the header theme toggle immediately flips light/dark and persists across reload; Settings → Appearance reflects the updated choice.

---

## Phase 17b — Standalone cooking-guide panes, paged CTA & timer end alert (M)

**Goal:** let cooking guides spawn as independent panes on wide screens (supporting multiple simultaneous recipes), remove the duplicate CTA in paged mode, fix timer button contrast in light mode, and alert with sound when the kitchen timer finishes.

**Scope**
- Standalone Cooking Guide panes on `lg+` (`types.ts`, `useWorkspace.ts`, `Workspace.tsx`, `App.tsx`):
  - Allow `PaneState.stack[0]` to be `{ kind: 'cooking-guide', recipeId }` (standalone guide pane).
  - Add `OPEN_COOKING_GUIDE_PANE` action: focuses an existing guide pane for the same `recipeId`; otherwise spawns a new pinned pane (up to `MAX_PANES = 3`) so Recipes stays open and multiple recipes can be cooked side-by-side. At 3 panes, replaces the least-recently-focused non-Recipes pane (or LRF pane) with a toast.
  - Persistence (`kukito_workspace_v1`) excludes transient cooking-guide panes so reload only restores tab-rooted panes (falling back to Pantry if none).
  - Narrow `< lg` continues opening `CookingGuideModal`.
- Single bottom CTA in paged mode (`CookingGuideContent.tsx`, `PagedSteps.tsx`):
  - Make `CookingGuideContent`'s steps wrapper `flex-1 min-h-0 flex flex-col` for `paged` so `PagedSteps` fills the height and anchors its progress bar + prev/next + primary CTA flush at the bottom.
  - Render the standalone `"Dish Finished! Deduct Ingredients"` footer only when `layout === 'list'`; in `paged` mode, `PagedSteps`'s own footer (`Mark done & next` → `Dish Finished! Deduct Ingredients` on the final step) replaces it.
- Light-mode timer contrast (`CookingGuideContent.tsx`, `PagedSteps.tsx`):
  - Give timer preset buttons (`+1m`, `+3m`, `+5m`, `+10m`, `+30s`), reset button, and close button explicit surface + border contrast (`bg-surface-sunken border border-border-strong text-foreground hover:bg-border`) so they remain clearly visible on `#fffdf9` light surfaces.
  - Ensure `PagedSteps` progress bar track has visible contrast on light mode (`bg-border`).
- Timer end notification with sound (`src/services/timerAlert.ts`, `CookingGuideContent.tsx`, `App.tsx`):
  - Synthesize a pleasant multi-tone kitchen chime via Web Audio API (`AudioContext`) — zero dependencies, offline-ready, unlocked on timer-start user gesture.
  - Add mute/unmute toggle on the timer widget (default unmuted) and use wall-clock `endsAt` countdown so background throttling doesn't drift the timer.
  - On reaching `0` from a running timer: play chime (unless muted), trigger optional `navigator.vibrate`, show an unmistakable visual `"Time's up!"` banner/state on the timer card with `Dismiss` / `+1m`, and fire a toast (`"Timer finished for <recipe>!"`) via `App.tsx`.

**Acceptance**
- At `1280px`+, starting Cooking Mode on Recipe A spawns a separate pane alongside Recipes; starting Cooking Mode on Recipe B spawns a 3rd pane with independent step progress and timer.
- Reloading does not restore transient cooking-guide panes.
- Paged cooking guide shows only one bottom CTA/control bar (progress + prev/next + primary action), anchored at the bottom.
- In light mode, all timer buttons (`+1m`, `+3m`, `+5m`, `+10m`, `+30s`, reset) and progress track are clearly visible.
- Letting a timer hit `0` plays the synthesized chime (when unmuted), shows the `"Time's up!"` alert + toast, and can be dismissed or muted without errors.

---

## Explicit non-goals in this plan

- No backend, no IndexedDB (that is `.ai/tasks/persistence-rework/`).
- No carousel/resize/theme dependency.
- No ingredient/equipment/deduction editor docking.
- No changes to Gemini request/response behavior.
