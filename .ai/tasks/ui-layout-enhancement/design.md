# Feature: UI Layout Enhancement

## Objective

Turn Kukito! from a fixed-width phone UI into an adaptive workspace:

1. dockable/resizable panes on wide viewports (phone behavior unchanged),
2. a paged, full-screen cooking guide readable from a distance,
3. a pantry filter that wraps instead of scrolling,
4. one navigation entry point per destination,
5. a fixed AI chat composer,
6. semantic color tokens with light/dark/system themes.

## Current Behavior (verified)

### Fixed-width shell

| Location | Constraint |
|---|---|
| `src/components/common/Header.tsx:13` | `max-w-md mx-auto` |
| `src/App.tsx:343` | `max-w-md mx-auto` on `<main>` |
| `src/components/common/BottomNav.tsx:23` | `max-w-md mx-auto` |
| `src/components/common/Toast.tsx:12` | `max-w-md mx-auto` |
| 8 modals | `max-w-md` (`RecipeModal` uses `max-w-lg`) |
| `src/App.tsx:325` | `min-h-screen ... pb-20` |

- The document itself scrolls; `BottomNav` is `fixed`; `Header` is `sticky`.
- `index.html` sets `maximum-scale=1.0, user-scalable=no` (no pinch zoom).
- `vite.config.ts` manifest sets `orientation: 'portrait'` — the installed PWA
  cannot rotate at all, independent of CSS.

### Cooking guide

`src/components/recipes/CookingGuideModal.tsx:150` renders every step as a
vertical checklist inside `max-w-md`, with the timer above and a fixed footer.
`RecipeStep` is `{ headline, description, ingredientNames }`
(`src/types/recipe.ts:8`). Step completion is index-based (`completedSteps: number[]`).

### Pantry filter

`src/components/pantry/CategoryFilter.tsx:27` uses `overflow-x-auto` plus a
`no-scrollbar` class that **is not defined anywhere** (`src/index.css` only styles
the webkit scrollbar). `QuickPrompts.tsx:18` has the same latent bug.
The category list omits the `other` member of `IngredientCategory`
(`src/types/index.ts:15`), so `other` items are only reachable via "All".

### Duplicate navigation

- `Header.tsx:33` settings gear → `setActiveTab('settings')`, and
  `BottomNav.tsx:18` Settings tab.
- `App.tsx:496` "Ask AI Chef" → `setActiveTab('ai')`, and `BottomNav.tsx:16`
  AI Chef tab.

### Chat composer clipping

`src/components/ai/ChatInterface.tsx:86` uses `h-[calc(100vh-140px)]` inside
`<main class="pt-4">`, below a sticky header, above a fixed 64px nav + safe-area.
`100vh` is the *large* viewport on mobile browsers, and `140px` matches neither the
header nor the nav, so the container is taller than the visible area and the
composer is pushed below the fold.

### Theme

- **654** hardcoded color utility occurrences across 21 files; **zero** `dark:`
  variants.
- `UserSettings.theme` exists (`src/types/index.ts:68`) but is never read.
- `<html class="dark">` in `index.html` has no effect: Tailwind v4 needs
  `@custom-variant dark` for class-based dark mode.
- Hardcoded hex: `#0b0f19` (`App.tsx:325`, `index.html:6,14`) vs manifest
  `theme_color: '#0f172a'` — already inconsistent.
- Scrollbar colors are hardcoded in `index.css` (`#334155`, `#475569`).
- `storageService.getSettings()` returns parsed JSON without merging defaults, so a
  stored record missing `theme` yields `undefined`.

## Desired Behavior

### Wide viewports (>= 1024px)

- The bottom bar stays; it remains the primary navigation.
- The content area is a horizontal strip of 1–3 **panes**.
- Any navigation-level surface can be opened in a pane: the five tabs, recipe
  detail, recipe editor, cooking guide.
- Each pane has its own header (title, pin toggle, close) and is resizable by
  dragging the divider between panes.
- Pinned panes are never replaced by bottom-nav navigation.
- Layout (which tabs are pinned, pane widths) survives reload.

### Narrow viewports (< 1024px)

- Exactly today's behavior: single column, bottom nav, modals for detail/editor/
  guide. Pin controls are hidden. The persisted wide layout is preserved but
  dormant.

### Cooking guide

Two layouts, user-selectable and persisted — the paged view is a mode, not a
replacement:

- **Paged** — one step per full-height page, horizontal swipe/scroll-snap, prev/next
  controls, "Step n of m" plus a progress bar, larger type for distance reading.
- **List** — today's vertical checklist; tapping a step toggles it done.

Default: **paged for fresh installs, list for users with an existing settings
record.** The layout can be changed from Settings and from a quick menu in the guide
header; switching mid-cook preserves completed steps and the current step. Timer
behavior is identical in both layouts.

### Settings

- A "Cooking Guide" section selects the guide layout (Paged / List), mirroring the
  quick switcher inside the guide.
- The bottom of Settings shows the app version and the build timestamp, so a user or
  supporter can tell which release an installed PWA is actually running.

## Constraints

- Mobile-first behavior must not regress below `lg`.
- No new runtime dependencies (no carousel, resize, or theming library).
- Offline-first / PWA behavior unchanged; no backend.
- Export/import v1 envelope (`docs/data-export-import.md`) must not change.
- `localStorage` remains the persistence layer for this task; the move to IndexedDB
  is `.ai/tasks/persistence-rework/`. Workspace layout is written through the same
  service so the later swap is a single implementation.
- `npm run build` is the only automated validation; no test/lint/typecheck scripts.
- Do not change Gemini request/response behavior.
- The existing list-style cooking guide must remain available and behaviorally
  identical; paged mode must not replace it.

## Decisions (confirmed with user)

| Decision | Choice |
|---|---|
| Dockable surfaces | Any navigation-level surface (tabs, detail, editor, guide) |
| Max panes | 3 |
| Resize | Drag divider, clamped, persisted |
| Narrow screens | Pinning disabled below `lg`, layout remembered |
| Pantry filter | Wrapping chip rows |
| Duplicate nav | Remove header gear + Recipes AI CTA |
| Theme default | Follow OS until the user explicitly picks Light/Dark |
| Token naming | Option D (hybrid) |
| Viewport zoom | Remove `user-scalable=no`; form controls at 16px |
| Dockable editors | Ingredient/equipment/deduction editors stay modal |
| Cooking guide | Two layouts (`paged`, `list`), user-selectable; paged for new installs, list for existing users |

## Architecture / Flow

### 1. App shell

```
<html data-theme="light|dark">
  <div class="flex h-dvh flex-col bg-background text-foreground">
    <Header />                                   // no settings gear
    <Workspace class="flex-1 min-h-0" />         // panes at lg, single pane below
    <BottomNav class="shrink-0" />               // no longer position: fixed
  </div>
</html>
```

Key changes:

- `h-dvh` instead of `min-h-screen`; `min-h-0` on the flex child so nested
  scrollers can shrink.
- `BottomNav` becomes a normal flex child (`shrink-0`) instead of `fixed`, and
  `pb-20` is removed from the root. This removes the 100vh/140px arithmetic
  entirely.
- `Header` stays a top bar at all widths; it no longer contains navigation.

### 2. Chat layout

`ChatInterface` becomes a flex column that fills its host:

```
<div class="flex h-full min-h-0 flex-col">
  <div class="shrink-0">toolbar</div>
  <div class="flex-1 min-h-0 overflow-y-auto">messages</div>
  <div class="shrink-0">quick prompts + composer</div>
</div>
```

No `calc(100vh - …)` anywhere. This works identically in a pane and on a phone.

### 3. Workspace model

```ts
// src/components/workspace/types.ts
export type Surface =
  | { kind: 'tab'; tab: TabType }
  | { kind: 'recipe-detail'; recipeId: string }
  | { kind: 'recipe-editor'; recipeId: string | null }
  | { kind: 'cooking-guide'; recipeId: string };

export interface PaneState {
  id: string;            // 'pane-<n>', stable for the session
  stack: Surface[];      // top = visible; tabs are always stack[0]
  pinned: boolean;
  widthPct: number;      // share of available width, panes sum to 100
}

export interface WorkspaceState {
  panes: PaneState[];    // 1..3, left to right
  activePaneId: string;
}
```

Rules:

- **Bottom nav** targets the active pane. If it is pinned, the first unpinned pane
  is targeted; if every pane is pinned and there is room, a new pane is created;
  at 3 pinned panes the least-recently-focused pane is replaced and a toast
  explains why.
- If the requested tab is already the root of some pane, that pane is focused
  instead of duplicating it.
- **Push/pop**: opening a detail/editor/guide pushes onto the focused pane's stack;
  closing pops. Closing a pane's root tab closes the pane (the last pane always
  falls back to Pantry).
- **Pin** toggles `pinned` on a pane. Pinned panes are skipped by bottom nav.
- Below `lg`, the workspace renders only `activePane.stack.at(-1)` and routes
  non-tab surfaces to the existing modal components.

### 4. Rendering a surface

```
SurfaceHost(surface)
  tab:pantry        -> <PantryView ... />
  tab:equipment     -> <EquipmentView ... />
  tab:ai            -> <ChatInterface ... />
  tab:recipes       -> <RecipesView ... />
  tab:settings      -> <SettingsView ... />
  recipe-detail     -> <RecipeDetailContent ... />
  recipe-editor     -> <RecipeEditorContent ... />
  cooking-guide     -> <CookingGuideContent ... />
```

The tab bodies currently inlined in `App.tsx` (`App.tsx:344-547`) are extracted into
`PantryView`, `EquipmentView`, `RecipesView` so they can be rendered in any pane.
State stays in `App.tsx` (single source of truth), passed down as props — no new
state library.

Surfaces resolve recipes by id from `recipes`. A persisted surface pointing at a
deleted recipe falls back to the Recipes tab (see Error Handling).

### 5. Resize

- The pane strip is a CSS grid: `grid-template-columns` built from each pane's
  `widthPct` plus fixed `8px` separators.
- Pointer drag on a separator adjusts the two adjacent panes, clamped to
  `min 320px` and `max container - 320px`; percentages are recomputed from the
  container width.
- Keyboard: separator is focusable (`role="separator"`, `aria-orientation="vertical"`,
  `aria-valuenow`), ArrowLeft/ArrowRight adjust by 2%, Home/End jump to the clamp.
- Writes are debounced (~300ms) and persisted.

### 6. Container queries, not viewport breakpoints, inside panes

A pane can be 320px or 900px wide on the same screen. Content therefore uses
Tailwind v4 container queries: each pane is `@container`, and grids use
`@[28rem]:grid-cols-2 @[48rem]:grid-cols-3`. Viewport breakpoints are only used for
the app shell (`lg`) and the cooking guide type scale.

### 7. Version tag

- `package.json` `version` is the single source of truth. It is injected at build
  time so the runtime never reads the package file:

```ts
// vite.config.ts
import pkg from './package.json';

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  // …
});
```

If the JSON import trips TS resolution in the config file (it is outside `src`,
so `tsconfig.json` does not check it), fall back to
`readFileSync(resolve(process.cwd(), 'package.json'))` — do **not** rely on
`new URL('./package.json', import.meta.url)`, which can point at Vite's temporary
config bundle.

- `src/env.d.ts` declares the two globals for TypeScript.
- `AboutSection` renders a muted footer at the very bottom of Settings:

```
Kukito! v0.2.0
Build 27 Nov 2026, 21:32 GMT+7
```

using explicit `Intl.DateTimeFormat` parts (`year`, `month`, `day`, `hour`, `minute`,
`timeZoneName: 'short'`) and `<time dateTime={__BUILD_TIME__}>`. `dateStyle` /
`timeStyle` are avoided because they cannot be combined with `timeZoneName` in every
engine.
- In dev (`import.meta.env.DEV`) the label reads "Development build" plus the dev
  server start time, so a dev timestamp is never mistaken for a release.
- Deliberately **not** tracked: the device's service-worker activation time.
  `registerType: 'autoUpdate'` reloads silently, and the build timestamp already
  answers "is my installed app stale?" without adding a persisted key.

### 8. Cooking guide layout modes

```ts
export type CookingGuideLayout = 'paged' | 'list';
```

- `UserSettings.cookingGuideLayout` persists the choice.
- Default resolution lives in `storageService.getSettings()`, not in a component:
  - no stored settings record → `'paged'` (fresh install);
  - stored record without the field → `'list'` (existing user, preserves today's
    behavior);
  - unknown value → `'list'`.
  Resolving it in the getter keeps the default stable across entry points and across
  the IndexedDB migration (the migrated record exists, so existing users stay on
  list).
- One state owner, two renderers. `CookingGuideContent` owns `completedSteps` and
  `currentStep`; `layout` selects:
  - `ListSteps` — current vertical checklist, tap-to-toggle (unchanged);
  - `PagedSteps` — full-height pages, explicit "Mark done & next".
- Switching mid-cook preserves both pieces of state: paged → list scrolls
  `currentStep` into view; list → paged opens the track at `currentStep`.
- Quick setting: a layout menu (icon + popover) in the guide header, not a blind
  cycling button, so a third mode can be added without changing the chrome. It writes
  the same persisted setting as the Settings screen.
- Extension point: a `layout → renderer` map. Adding a mode is a union member, a
  renderer, and a menu entry; timer and completion logic are untouched.

## Token Naming Options

The request asked for established conventions before a tailored scheme. These are
the three mainstream options and why the recommendation is a hybrid.

### Option A — Material Design 3 roles

`surface`, `surface-container-low/lowest/high/highest`, `on-surface`,
`on-surface-variant`, `outline`, `outline-variant`, `primary`, `on-primary`,
`primary-container`, `on-primary-container`, `secondary`, `tertiary`, `error`,
`on-error`, `inverse-surface`, `scrim`.

- **Pros:** accessible-by-construction naming; container levels encode elevation.
- **Cons:** ~20 roles; the container/elevation model does not map to this flat card
  UI; long utilities (`bg-surface-container-high`); no success/warning roles.

### Option B — Bootstrap 5.3

`body-bg`, `body-color`, `body-secondary-color`, `body-tertiary-color`,
`border-color`, `emphasis-color`, `primary`, `secondary`, `success`, `danger`,
`warning`, `info`, `primary-subtle`, `primary-emphasis`.

- **Pros:** simple; action + status semantics already present.
- **Cons:** `body-*` is page-centric, not component-centric (`bg-body-bg`); each
  color needs subtle/emphasis pairs; `secondary` means gray.

### Option C — shadcn/Radix (Tailwind de facto)

`background`, `foreground`, `card`, `card-foreground`, `popover`, `primary`,
`primary-foreground`, `secondary`, `secondary-foreground`, `muted`,
`muted-foreground`, `accent`, `accent-foreground`, `destructive`,
`destructive-foreground`, `border`, `input`, `ring`.

- **Pros:** short utilities (`bg-card`, `text-muted-foreground`), Tailwind-native,
  widely documented, pairs with `@theme inline`.
- **Cons:** `secondary`/`accent` are *surface* roles here, which directly conflicts
  with the Material meaning of "secondary/accent brand color"; no success/warning.

### Option D — Recommended hybrid (shadcn vocabulary + explicit brand/status roles)

The naming problem is that **"secondary" and "accent" mean different things in
Material (brand roles) and shadcn (surface roles)**. Mixing them produces a system
where `bg-accent` silently means "hover background". The recommendation encodes the
*role* instead:

| Group | Tokens | Tailwind utilities |
|---|---|---|
| Page/canvas | `background` | `bg-background` |
| Surfaces | `surface`, `surface-raised`, `surface-sunken` | `bg-surface`, `bg-surface-raised` |
| Lines | `border`, `border-strong`, `input` | `border-border`, `border-border-strong`, `border-input` |
| Text | `foreground`, `muted-foreground`, `subtle-foreground` | `text-foreground`, `text-muted-foreground` |
| Brand | `primary`, `primary-hover`, `primary-foreground`, `primary-text` | `bg-primary`, `text-primary-text` |
| Status | `success`, `warning`, `danger`, `info` (+ `-foreground` where solid fills are used) | `text-success`, `bg-danger` |
| Focus | `ring` | `ring-ring` |

- `primary` is the orange brand fill; `primary-text` is the readable accent text
  (orange-400 on dark, amber-700 on beige) because one value cannot serve both a
  button fill and small text with acceptable contrast.
- No `secondary`/`accent` in v1. If a second brand color is ever needed, add
  `accent` explicitly as a brand role and document it, rather than inheriting
  shadcn's surface meaning.
- Tinted backgrounds use opacity modifiers (`bg-primary/15`) — Tailwind v4 resolves
  these with `color-mix`, so no extra tokens are needed.

**Approved: Option D.** Options A/B/C were presented and rejected (2026-11-27). The
migration mapping below is written for D.

### Token values

| Token | Light (beige/orange) | Dark (current look) | Replaces |
|---|---|---|---|
| `background` | `#FAF6F0` | `#0B0F19` | `bg-[#0b0f19]`, body bg |
| `surface` | `#FFFDF9` | `#0F172A` | `bg-slate-900` |
| `surface-raised` | `#FFFFFF` | `#1E293B` | `bg-slate-800` |
| `surface-sunken` | `#F2EAE0` | `#020617` | `bg-slate-950` |
| `border` | `#E6DBCC` | `#1E293B` | `border-slate-800` |
| `border-strong` | `#D6C7B4` | `#334155` | `border-slate-700` |
| `input` | `#FFFFFF` | `#020617` | input backgrounds |
| `foreground` | `#2B2118` | `#F1F5F9` | `text-white`, `text-slate-100/200` |
| `muted-foreground` | `#6B5B4B` | `#94A3B8` | `text-slate-400` |
| `subtle-foreground` | `#9A8A78` | `#64748B` | `text-slate-500/600` |
| `primary` | `#C2410C` | `#EA580C` | `bg-orange-600`, `border-orange-500` |
| `primary-hover` | `#9A3412` | `#F97316` | `hover:bg-orange-500` |
| `primary-foreground` | `#FFFFFF` | `#FFFFFF` | `text-white` on orange |
| `primary-text` | `#B45309` | `#FB923C` | `text-orange-400/300` |
| `success` | `#15803D` | `#10B981` | emerald |
| `warning` | `#B45309` | `#F59E0B` | amber |
| `danger` | `#B91C1C` | `#EF4444` | red |
| `info` | `#1D4ED8` | `#3B82F6` | blue |
| `ring` | `#C2410C` | `#EA580C` | focus rings |

Contrast note: orange-600 (`#EA580C`) on a beige canvas fails AA for small text,
which is why light mode uses orange-700 (`#C2410C`) for `primary` and amber-700
(`#B45309`) for `primary-text`. Verify each pairing at implementation time.

### CSS structure

```css
/* src/styles/theme.css, imported by index.css */
@import "tailwindcss";

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* `inline` is required: values reference runtime variables, so Tailwind must not
   bake them in at build time (otherwise theme switching cannot work). */
@theme inline {
  --color-background: var(--k-background);
  --color-surface: var(--k-surface);
  /* … */
}

:root { color-scheme: light; --k-background: #FAF6F0; /* … */ }
[data-theme="dark"] { color-scheme: dark; --k-background: #0B0F19; /* … */ }
```

### Theme resolution

- `UserSettings.theme: 'system' | 'light' | 'dark'`, default `'system'`.
- An inline script in `index.html` (before the app module) resolves the theme and
  sets `document.documentElement.dataset.theme` before first paint:

```html
<script>
  (function () {
    try {
      var raw = localStorage.getItem('kukito_settings_v1');
      var pref = raw ? JSON.parse(raw).theme : 'system';
      var dark = pref === 'dark' || (pref !== 'light' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    } catch (e) {
      document.documentElement.dataset.theme = 'light';
    }
  })();
</script>
```

- `App.tsx` applies the theme on change and listens to
  `matchMedia('(prefers-color-scheme: dark)')` only while the preference is
  `'system'`; the listener is removed on cleanup.
- The same effect updates `<meta name="theme-color">` to `#FAF6F0` / `#0B0F19`.
- Settings gains an Appearance section: System / Light / Dark.
- `storageService.getSettings()` must merge stored values over defaults and validate
  `theme`, so records written before this change do not yield `undefined`.
- PWA manifest `theme_color` is static and cannot follow the toggle; it stays a
  single value and the limitation is documented (not a bug to fix here).

## Implementation

Execution is split into 19 independently shippable phases, ordered XS → M and
constrained only by hard dependencies. The ordered checklist, per-phase file lists,
acceptance criteria and stop points live in `phases.md`; this section maps the
subsystems to that order.

| Phase group | Phases | Subsystem | Design reference |
|---|---|---|---|
| Independent quick wins | 1–4 | version tag, chrome, pantry chips, viewport | §7, §1 |
| Shell | 5 | flex shell + chat fix | §1, §2 |
| Theme | 6–10 | tokens, three migration slices, light/system | Token Naming Options |
| Cooking guide | 11–12b | list extraction, paged mode, switcher/default | §8 |
| Surfaces | 13a–13b | detail/editor content extraction | §4 |
| Workspace | 14–16 | foundation, panes/routing, resize/persistence | §3, §5, §6 |

Rules carried from the abandoned all-at-once attempt:

- Theme migration happens **after** the shell and **before** any new component work.
- Cooking guide and surface extraction happen **before** the workspace.
- No phase may end without `npm run build` passing and the app usable.
- If a phase cannot be completed in one session, split it (as 12/13/15 already are)
  rather than continuing into the next phase.

## Files

### Create

- `src/styles/theme.css` — tokens, `@custom-variant`, base colors
- `src/hooks/useMediaQuery.ts` — `matchMedia` hook
- `src/components/workspace/types.ts` — `Surface`, `PaneState`, `WorkspaceState`
- `src/components/workspace/useWorkspace.ts` — reducer + persistence
- `src/components/workspace/Workspace.tsx` — grid / single-pane switch
- `src/components/workspace/Pane.tsx` — pane chrome + content
- `src/components/workspace/PaneHeader.tsx`
- `src/components/workspace/ResizeHandle.tsx`
- `src/components/workspace/SurfaceHost.tsx`
- `src/components/pantry/PantryView.tsx` — extracted from `App.tsx`
- `src/components/equipment/EquipmentView.tsx` — extracted from `App.tsx`
- `src/components/recipes/RecipesView.tsx` — extracted from `App.tsx`
- `src/components/recipes/RecipeDetailContent.tsx`
- `src/components/recipes/RecipeEditorContent.tsx`
- `src/components/recipes/CookingGuideContent.tsx`
- `src/components/recipes/StepIngredientChips.tsx`
- `src/components/recipes/ListSteps.tsx` — current checklist, unchanged behavior
- `src/components/recipes/PagedSteps.tsx` — swipe/scroll-snap step pages
- `src/components/recipes/CookingGuideLayoutMenu.tsx` — quick layout switcher
- `src/components/settings/AppearanceSettings.tsx`
- `src/components/settings/AboutSection.tsx` — version + build time footer
- `src/env.d.ts` — `__APP_VERSION__` / `__BUILD_TIME__` global declarations

### Modify

- `index.html` — theme boot script, remove `class="dark"`, viewport, theme-color
- `src/index.css` — import tokens, `no-scrollbar` utility, base body colors
- `src/App.tsx` — shell, workspace wiring, theme effect, removed duplicates
- `src/components/common/Header.tsx` — remove gear + AI badge + prop
- `src/components/common/BottomNav.tsx` — flex child instead of fixed
- `src/components/common/Toast.tsx` — offset
- `src/components/ai/ChatInterface.tsx` — flex height fix
- `src/components/ai/QuickPrompts.tsx` — token colors (scroll retained)
- `src/components/pantry/CategoryFilter.tsx` — wrapping chips + `other`
- `src/components/recipes/RecipeDetailModal.tsx` — use `RecipeDetailContent`
- `src/components/recipes/RecipeModal.tsx` — use `RecipeEditorContent`
- `src/components/recipes/CookingGuideModal.tsx` — use `CookingGuideContent`; pass
  `layout` + `onChangeLayout`
- `src/components/settings/SettingsView.tsx` — Appearance + Cooking Guide +
  `AboutSection`
- `src/services/storage.ts` — settings defaults merge (theme + layout default rule);
  workspace key helpers
- `src/types/index.ts` — `theme` union + `CookingGuideLayout`
- `vite.config.ts` — manifest `orientation: 'any'`; `define` for version/build time
- All remaining components — literal color → token migration (Phases 7–9):
  `IngredientCard`, `IngredientModal`, `EquipmentCard`, `EquipmentModal`,
  `OnboardingModal`, `RecipeCard`, `RecipeCardAi`, `DeductionModal`,
  `RecipeShareModal`, `ExportImportSection`, `Toast`

## API Changes

None public. Internal props change:

- `Header` loses `onOpenSettings`.
- `SettingsView` gains appearance props (`settings.theme` + `onSaveSettings` already
  covers it) and renders the Cooking Guide layout section from
  `settings.cookingGuideLayout`.
- `ChatInterface` / `RecipeDetailModal` / `RecipeModal` keep their current props; the
  extracted `*Content` components take the same props minus the overlay concerns.
- `CookingGuideModal` / `CookingGuideContent` gain `layout: CookingGuideLayout` and
  `onChangeLayout(next): void`; `App.tsx` supplies them from settings and persists
  through `onSaveSettings`.

## Data / Database Changes

- `UserSettings.theme`: `'dark' | 'light'` → `'system' | 'light' | 'dark'`,
  default `'system'`.
- `UserSettings.cookingGuideLayout`: `'paged' | 'list'`; default `'paged'` when no
  settings record exists, `'list'` when a record exists without the field.
- `storageService.getSettings()` merges over defaults (fixes existing records with a
  missing `theme`) and resolves the layout default rule.
- New key `kukito_workspace_v1`:
  `{ version: 1, activeIndex: number, panes: { rootTab, pinned, widthPct }[] }`.
  Validated on read; unknown tabs/pins dropped; widths renormalized to sum 100.
- No change to the export envelope (`version: 1`, four collections).

## Configuration

- `vite.config.ts`: `manifest.orientation` `'portrait'` → `'any'`.
- `vite.config.ts`: `define` injects `__APP_VERSION__` (from `package.json`) and
  `__BUILD_TIME__` (ISO string at config evaluation).
- `index.html`: viewport meta without `maximum-scale`/`user-scalable`; theme boot
  script; `<html>` without `class="dark"`.
- PWA `theme_color`/`background_color` remain static; documented limitation.

## Error Handling

- **Corrupt workspace payload** → ignore, fall back to a single Pantry pane.
- **Persisted surface references a deleted recipe** → fall back to the Recipes tab
  and drop the stale surface.
- **All panes pinned and navigation requested at 3 panes** → replace the
  least-recently-focused pane, toast "All panes are pinned".
- **Resize below minimum** → clamp; never allow a zero-width pane.
- **`matchMedia` unavailable** (older webview) → default to light; guard access.
- **Theme parse failure in the boot script** → light, no throw.
- **Storage write failure for layout** → silent (layout is non-critical), logged in
  dev only.

## Security Considerations

- No new data categories; no secrets involved in this task.
- Theme preference is read from `kukito_settings_v1` in an inline script. The script
  must not interpolate data into HTML — it only sets a `data-*` attribute from a
  fixed whitelist (`'light' | 'dark'`), so stored values cannot inject markup.
- `user-scalable=no` removal is an accessibility improvement; ensure 16px inputs so
  iOS does not zoom unexpectedly.

## Testing

No automated suite exists. Validation plan:

1. `npm run build` after each phase.
2. `grep` acceptance for literal colors (Phases 7–9).
3. Manual matrix:
   - phone portrait 375×667 and 390×844: no horizontal scroll, composer visible,
     chat scrolls, bottom nav clears safe area;
   - phone landscape 844×390: usable, no clipped composer;
   - tablet 1024×768 and 1280×800: 1/2/3 panes, resize, pin, reload persistence;
   - narrow < 1024 with a persisted 3-pane layout: single pane, no pin controls.
4. Cooking guide: swipe, buttons, keyboard, timer across pages, 0/1/long steps,
   finish → deduction modal.
5. Theme: first launch with OS light and OS dark, explicit override survives reload,
   no flash of wrong theme, `theme-color` updates.
6. PWA: installed app rotates after manifest change (requires rebuild + reinstall).
7. Version tag: `npm run build && npm run preview` — displayed version equals
   `package.json`, timestamp equals the build time, and reloading does not change it.
8. Cooking guide modes: list and paged both complete the flow; switching mid-cook
   keeps completed steps and the current step; the choice survives reload; a fresh
   profile defaults to paged and a profile with an existing settings record defaults
   to list.

## Edge Cases

- Pinning the Settings tab while another pane shows Settings (duplicate surface) →
  focus the existing pane instead of duplicating.
- Recipe editor opened in a pane while the same recipe is open in another pane →
  last write wins; acceptable, documented.
- Deleting a recipe that is open in a pane → that pane falls back to Recipes.
- Closing the last pane → Pantry.
- Resizing while a modal is open → no effect (modals are overlays).
- Chat streaming continues when its pane loses focus; `scrollRef` scrolling only
  applies to the mounted instance.
- Very narrow pane (320px) → container queries collapse grids to one column; header
  title truncates.
- Reduced motion → no smooth scroll in the cooking guide.
- Build time renders in the viewer's timezone; the `<time dateTime>` attribute keeps
  the UTC value for machines.
- A long localized date on a 320px screen wraps and stays centered.
- A cached PWA shows an older build time — that is intended; it exposes staleness.
- Switching cooking-guide layout while the timer runs does not touch the timer.
- Switching to list scrolls the current step into view; switching to paged opens that
  page.
- An unknown/legacy `cookingGuideLayout` value falls back to `list`.
- A recipe with zero steps shows the empty state and the finish action in both modes.

## Open Questions

None. All decisions were confirmed with the user on 2026-11-27:

- Token naming: **Option D** (hybrid shadcn vocabulary + brand/status roles).
- Viewport zoom: **remove** `user-scalable=no`; form controls at 16px.
- Ingredient/equipment/deduction editors: **stay modal**, not dockable.
- Dockable surfaces: tabs, recipe detail, recipe editor, cooking guide only.

## Implementation Notes

- Phases 1–3 are independent quick wins: version tag, chrome cleanup, pantry chips.
  Each is low-risk and does not touch the layout model.
- Phase 6 (theme foundation) must land before migrations 7–9 and before any new
  component work (11–16), so markup is written against tokens.
- Do not introduce a carousel, resize, or theming dependency.
- Keep `App.tsx` as the single state owner; the workspace is layout state only.
- Use container queries inside panes. Viewport breakpoints inside a resizable pane
  are a bug.
- Preserve the `safe-pb`/`safe-pt` behavior when converting the nav from `fixed` to a
  flex child.
- The persistence task (`.ai/tasks/persistence-rework/`) will move
  `kukito_workspace_v1` into IndexedDB; write it through `storageService` now so that
  swap is contained.
- Never hardcode a version string in the UI; `package.json` is the only source.
- Resolve the cooking-guide layout default in `storageService.getSettings()`, not in
  the component, or the fresh-vs-existing rule will diverge between entry points and
  break after the IndexedDB migration.
- Keep `paged` and `list` behind a renderer map; do not fork timer/completion logic
  per layout.

## Phase 17 Refinements (User Feedback, 2026-12-06)

Post-implementation review identified seven concrete UX improvements, split into **Phase 17a** and **Phase 17b**:

### 17a-1. Wide-screen container width (~65–70%)
- Currently `Workspace` spans `100%` of the viewport at `lg+`, which makes 1–2 panes uncomfortably wide on 1440px–2560px displays.
- Constrain the wide workspace and matching `Header` inner row to:
  - 1 pane: `lg:w-[70%] lg:max-w-4xl lg:mx-auto`
  - 2–3 panes: `lg:w-[min(100%,max(70vw,980px))] lg:max-w-[1600px] lg:mx-auto`
  - Frame the centered workspace with subtle `lg:border-x lg:border-border/60`.
- Why the `980px` floor for 2–3 panes: 3 panes × `320px` min-width + 2 × `8px` resize handles = `976px`, so a `1024px–1280px` laptop can still hold 3 unsquished panes while `1440px–1920px` monitors sit cleanly at 70% (`1008px–1344px`).

### 17a-2. Card & button responsiveness when panes are pinned
- Root cause: `@[28rem]` (`448px`) split a `460px` pinned pane into two `~210px` columns, crushing `RecipeCard`'s 4-button footer (`~290px` min) and `IngredientCard`'s stepper (`~135px`). `CategoryFilter`'s `@[28rem]:grid-cols-3` caused 3 narrow columns where labels wrapped badly.
- Fix:
  - Raise container-query thresholds to match actual card minimums:
    - `RecipesView`: `grid-cols-1 @[42rem]:grid-cols-2 @[64rem]:grid-cols-3`
    - `PantryView` / `EquipmentView`: `grid-cols-1 @[36rem]:grid-cols-2 @[56rem]:grid-cols-3`
    - `CategoryFilter`: `grid-cols-2 @[34rem]:grid-cols-3 @[52rem]:grid-cols-4`
  - Harden `RecipeCard` (`flex-wrap gap-2` footer, `flex-wrap` + `whitespace-nowrap` action buttons, `min-w-0 truncate` badge) and `IngredientCard` (`shrink-0` stepper & status pills).

### 17a-3. Header theme toggle
- Add a single-tap theme toggle button (Sun/Moon) on the right side of `Header.tsx`.
- Toggles between explicit `'light'` and `'dark'` based on the currently resolved theme (so one click always gives immediate visual feedback even when starting from `'system'`), persisting through `onSaveSettings`. Settings → Appearance retains the full 3-way `System / Light / Dark` selector.

### 17b-1. Standalone Cooking Guide panes on wide screens
- Currently `handleStartCooking` pushes `cooking-guide` onto the active pane's stack, hiding the Recipes list and blocking simultaneous recipes.
- Allow `PaneState.stack[0]` to be `{ kind: 'cooking-guide', recipeId }` (standalone guide pane) via a new `OPEN_COOKING_GUIDE_PANE` reducer action:
  - If a pane already hosts that recipe's cooking guide, focus it.
  - Otherwise, if `panes.length < 3`, spawn a new pane (`pinned: true` so bottom-nav clicks don't wipe an active cooking session/timer).
  - If already at 3 panes, replace the least-recently-focused non-Recipes pane (or LRF pane if all are guides/Recipes) and surface a toast.
- `getRootTab(pane)` returns `TabType | null`; `kukito_workspace_v1` persists only tab-rooted panes so reloads never resurrect stale cooking sessions.
- Below `lg`, `CookingGuideModal` behavior is unchanged.

### 17b-2. Single bottom control bar in Paged Cooking Guide
- Root cause: `CookingGuideContent` always rendered a bottom `"Dish Finished! Deduct Ingredients"` CTA while `PagedSteps` also rendered its own progress bar + prev/next + primary CTA above it, producing two stacked primary CTAs.
- Fix: render `CookingGuideContent`'s standalone done footer only when `layout === 'list'`. In `paged` mode, give the steps host `flex-1 min-h-0 flex flex-col` so `PagedSteps`'s own progress + prev/next + CTA (`Mark done & next` → `Dish Finished! Deduct Ingredients` on the last step) acts as the sole bottom footer.

### 17b-3. Timer button visibility in light mode
- Root cause: timer preset buttons (`+1m`, `+3m`, `+5m`, `+10m`, `+30s`) used borderless `bg-surface-raised` (`#ffffff` in light mode) on a `bg-surface` (`#fffdf9`) card, making them appear invisible/transparent.
- Fix: style timer preset/control buttons with `bg-surface-sunken border border-border-strong text-foreground hover:bg-border` (and give the `PagedSteps` progress bar track `bg-border`) for clear contrast in both light and dark themes.

### 17b-4. Timer end notification with sound
- Create `src/services/timerAlert.ts` using the native Web Audio API (`AudioContext` / `webkitAudioContext`) to synthesize a pleasant multi-tone kitchen chime (zero external audio files or runtime dependencies; fully offline).
- Unlock/resume `AudioContext` on the timer-start button click so mobile autoplay policies permit audio when the timer finishes.
- Track wall-clock target timestamp (`endsAtRef`) for drift-free countdowns and a `timerFinished` visual state (`"Time's up!"` highlighted timer card with `Dismiss` and `+1m`), mute toggle on the timer widget (default unmuted), optional `navigator.vibrate`, and a toast notification (`"Timer finished for <recipe>!"`) via `App.tsx`.
