# UI Layout Enhancement

## Objective

Make Kukito! usable as a wide-screen cooking workspace without changing the phone
experience: dockable/resizable panes, selectable cooking-guide layouts (paged or
list), a non-scrolling pantry filter, a single entry point per destination, a fixed
AI chat composer, and a semantic color-token system with light/dark/system themes.

## Status

IMPLEMENTED — All phases (1–17b) complete on `feature/ui-layout-enhancement`.

## Completed phases

- Phase 1 — Version tag in Settings (XS): DONE
- Phase 2 — Chrome cleanup (XS): DONE
- Phase 3 — Pantry filter chips + `no-scrollbar` (XS): DONE
  - Refined: chips use a 2-column grid (`grid-cols-2`) instead of flex-wrap; all 9 categories + counts preserved.
  - Refined: chip content uses justify-between so icon+label sit left and count sits right.
  - Refined: removed `whitespace-nowrap` so labels wrap instead of overflowing at 320px (verified via Playwright).
- Phase 4 — Manifest orientation + viewport + input sizing (S): DONE
  - Deviation: chat textarea uses `text-sm` (14px) for visual consistency with rest of UI instead of `text-base` (16px). Pantry search input remains `text-base` per Phase 4 requirement. This is a deliberate visual tradeoff.
- Phase 5 — App shell + chat composer fix (S): DONE
- Phase 5 refinement — AI chat composer polish (text-sm, bottom padding, auto-expanding textarea): DONE
- Phase 5 refinement 2 — remove persistent chat textarea scrollbar (overflow-y-hidden): DONE
- Phase 6 — Theme foundation (S): DONE
- Phase 7 — Theme migration A: shell + pantry + equipment (M): DONE
- Phase 8 — Theme migration B: recipes + modals (M): DONE
- Phase 9 — Theme migration C: AI + settings + onboarding (M): DONE
- Phase 10 — Light palette + system default + Appearance (M): DONE
- Phase 11 — Cooking guide: `ListSteps` extraction + setting field (S): DONE
- Phase 12a — Cooking guide: `PagedSteps` (M): DONE
- Phase 12b — Cooking guide: switcher + Settings + default rule (S): DONE
- Phase 13a — Extract `RecipeDetailContent` (S): DONE
- Phase 13b — Extract `RecipeEditorContent` (S): DONE
- Polish fixes — Light-theme foreground text, sticky Recipes header, Cooking Guide close button & paged chip gap, screen bottom padding, inline AI nav item: DONE
- Phase 14 — Workspace foundation (state, single-pane host) (M): DONE
- Phase 15a — Pane chrome + tab routing (M): DONE
- Phase 15b — Dock detail/editor/guide + narrow fallback (M): DONE
- Phase 16 — Resize + layout persistence (M): DONE
- Phase 17a — Wide max-width, card responsiveness & header theme toggle (M): DONE
- Phase 17b — Standalone cooking-guide panes, paged CTA & timer end alert (M): DONE

## Active

None — ready for review / knowledge update.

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

- [x] Up to 3 panes, each with a header (title, pin, close)
- [x] Any navigation-level surface can dock: Pantry, Equipment, AI Chef, Recipes,
      Settings, recipe detail, recipe editor, cooking guide
- [x] Bottom nav navigates the active unpinned pane; pinned panes are not replaced
- [x] Opening a detail/editor/guide pushes into the focused pane on lg; stays a
      modal below lg (current behavior preserved)
- [x] Drag divider resizes adjacent panes; min width enforced; keyboard-resizable
- [x] Pane widths + pinned tabs persist across reload; transient stacks do not
- [x] Below `lg`: single pane, no pin controls, current modal behavior unchanged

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

- [x] Settings shows the app version, sourced from `package.json`
- [x] Settings shows the build timestamp, locale-formatted and machine-readable
- [x] A stale installed PWA is identifiable from the displayed build time

### 7. Phase 17 refinements (from user feedback, 2026-12-06)

- [x] Wide-screen content constrained to ~65–70% centered width (with safe floor for 3-pane clamps)
- [x] Recipe list and Pantry cards/buttons stay unsquished when 1–2 panes are pinned
- [x] On wide screens (`lg+`), Cooking Guide spawns its own separate pane so multiple recipes can be cooked simultaneously alongside the Recipes list
- [x] Paged cooking guide has a single bottom control bar (progress + prev/next + primary CTA replaces the duplicate bottom done CTA)
- [x] Timer buttons and progress track remain clearly visible in light mode
- [x] Header includes a quick theme toggle button in the top bar
- [x] Cooking guide timer end triggers a visual + audio notification (Web Audio API chime, mute toggle, toast)

## Phases

One phase per session/commit; stop at the end of each. Full scope, file lists and
acceptance criteria live in `phases.md`.

| # | Phase | Effort | Deps |
|---|---|---|---|
| 1 | Version tag in Settings | XS | — |
| 2 | Chrome cleanup (gear, AI CTA, AI badge) | XS | — |
| 3 | Pantry filter chips + `no-scrollbar` | XS | — |
| 4 | Manifest orientation + viewport + input sizing | S | — |
| 5 | App shell + chat composer fix | S | — |
| 6 | Theme foundation (tokens, dark parity) | S | 5 |
| 7 | Theme migration A: shell + pantry + equipment | M | 6 |
| 8 | Theme migration B: recipes + modals | M | 6 |
| 9 | Theme migration C: AI + settings + onboarding | M | 6 |
| 10 | Light palette + system default + Appearance | M | 7–9 |
| 11 | Cooking guide: `ListSteps` + setting field | S | 8, 10 |
| 12a | Cooking guide: `PagedSteps` + renderer map | M | 11 |
| 12b | Cooking guide: switcher + Settings + default rule | S | 12a |
| 13a | Extract `RecipeDetailContent` | S | 8, 10 |
| 13b | Extract `RecipeEditorContent` | S | 8, 10 |
| 14 | Workspace foundation (state, single-pane host) | M | 5, 12b, 13b |
| 15a | Pane chrome + tab routing | M | 14 |
| 15b | Dock detail/editor/guide + narrow fallback | M | 15a |
| 16 | Resize + layout persistence | M | 15a |
| 17a | Wide max-width, card responsiveness & header theme toggle | M | 16 |
| 17b | Standalone cooking-guide panes, paged CTA & timer end alert | M | 16 |

No phase is rated L: the previously "L" work is split at natural seams (12, 13, 15, 17).
Do not merge the halves.

## Artifacts

- `phases.md` — ordered execution plan (scope, files, acceptance, stop points)
- `design.md` — full technical design (token naming, pane model, subsystem details)
- Related: `.ai/tasks/persistence-rework/` — workspace layout moves from
  localStorage to IndexedDB there

## Next Step

Implement **Phase 1 (version tag)** only, commit it, and stop. Then Phase 2.
