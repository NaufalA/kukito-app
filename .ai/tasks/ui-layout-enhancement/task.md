# UI Layout Enhancement

## Objective

Make Kukito! usable as a wide-screen cooking workspace without changing the phone
experience: dockable/resizable panes, selectable cooking-guide layouts (paged or
list), a non-scrolling pantry filter, a single entry point per destination, a fixed
AI chat composer, and a semantic color-token system with light/dark/system themes.

## Status

DESIGN_READY — all decisions confirmed (2026-11-27); awaiting implementation
go-ahead. Phase 1 can ship independently of the rest.

## Decisions (confirmed with user, 2026-11-27)

- **Wide viewport:** keep the bottom bar; screens are **pinnable/dockable** panes.
  Any navigation-level surface can dock (tabs, recipe detail, recipe editor,
  cooking guide).
- **Max panes:** 3 side by side.
- **Resize:** drag divider, clamped, widths persisted across reloads.
- **Narrow screens:** pinning disabled below `lg` (1024px); layout is remembered.
- **Pantry filter:** wrapping chip rows (no horizontal scroll).
- **Duplicate nav:** remove header settings gear and the Recipes "Ask AI Chef" CTA;
  bottom nav is the single navigation source.
- **Theme:** follow OS on first launch; explicit Light/Dark override persists.
  Token naming: **Option D** (hybrid shadcn vocabulary + brand/status roles).
- **Viewport:** remove `user-scalable=no` / `maximum-scale`; form controls at 16px.
- **Dockable surfaces:** tabs, recipe detail, recipe editor, cooking guide only.
  Ingredient/equipment/deduction editors stay modal.
- **Cooking guide:** paged is a *mode*, not a replacement. Two layouts (`paged`,
  `list`), selectable in Settings and via a quick switcher in the guide. Default:
  paged for fresh installs, list for existing settings records.

## Requirements

### 1. Dockable workspace (lg+)

- [ ] Up to 3 panes, each with a header (title, pin, close)
- [ ] Any navigation-level surface can dock: Pantry, Equipment, AI Chef, Recipes,
      Settings, recipe detail, recipe editor, cooking guide
- [ ] Bottom nav navigates the active unpinned pane; pinned panes are not replaced
- [ ] Opening a detail/editor/guide pushes into the focused pane on lg; stays a
      modal below lg (current behavior preserved)
- [ ] Drag divider resizes adjacent panes; min width enforced; keyboard-resizable
- [ ] Pane widths + pinned tabs persist across reload; transient stacks do not
- [ ] Below `lg`: single pane, no pin controls, current modal behavior unchanged

### 2. Cooking guide layout modes

- [ ] Paged layout: one step per full-height page, swipe / scroll-snap, prev/next,
      step counter, progress bar, keyboard arrows, larger type
- [ ] List layout: today's vertical checklist preserved (tap-to-toggle)
- [ ] Layout is user-selectable and persisted; quick switcher in the guide header
      plus a Settings section
- [ ] Default: paged for fresh installs, list for existing settings records
- [ ] Switching mid-cook preserves completed steps and the current step
- [ ] Timer widget preserved exactly in both layouts
- [ ] Ingredient chips per step preserved
- [ ] Works inside a pane and as a full-screen modal

### 3. Pantry filter

- [ ] Categories wrap into rows; no horizontal scrollbar
- [ ] Counts preserved; missing `other` category added

### 4. Chrome cleanup

- [ ] Remove header settings gear (bottom nav keeps Settings)
- [ ] Remove Recipes "Ask AI Chef" CTA (bottom nav keeps AI Chef)
- [ ] Remove the "AI" badge next to the Kukito! title
- [ ] Fix AI chat composer sinking below the fold

### 5. Theme system

- [ ] Semantic tokens defined in one file; components reference only tokens
- [ ] Light (beige/orange) + dark palettes; system default; explicit override
- [ ] No flash of wrong theme on load
- [ ] `theme-color` follows the resolved theme; PWA manifest limitation documented

### 6. Version tag (independent)

- [ ] Settings shows the app version, sourced from `package.json`
- [ ] Settings shows the build timestamp, locale-formatted and machine-readable
- [ ] A stale installed PWA is identifiable from the displayed build time

## Phases

| Phase | Scope | Depends on |
|---|---|---|
| 1 | App shell + chrome cleanup + chat fix + pantry chips | — |
| 2 | Theme tokens (dark parity) + light palette + system default | 1 |
| 3 | Extract surface content components from modals | 1 |
| 4 | Workspace panes, resize, persistence | 2, 3 |
| 5 | Cooking guide layout modes (paged + list) | 3 |
| 6 | Version tag in Settings | — |

## Artifacts

- `design.md` — full technical design (token naming options, pane model, phases)
- Related: `.ai/tasks/persistence-rework/` — workspace layout moves from
  localStorage to IndexedDB there

## Next Step

Implement Phase 1 (shell, chrome cleanup, chat fix, pantry chips) and commit it
independently; then Phase 2 (theme tokens).
