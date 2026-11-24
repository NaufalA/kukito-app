# ADR 0002: Share-sheet file transfer for single-recipe sharing

- Status: Accepted
- Date: 2026-11-24 (decision made 2026-10-04)

## Context

Users want to send an individual recipe between devices (phone ↔ PC) without the
whole-kitchen export of [ADR 0001](0001-versioned-json-envelope.md). Constraints:
offline-first, no backend, and — after an earlier review — a good on-device
experience (the transfer must feel native). Candidates considered:

- **QR codes** — built first, then rejected by the user after review: a recipe
  QR is a dense, hard-to-scan image, and the ~3 KB ceiling at error-correction
  level L is a fundamental capacity limit. Kept dormant in a git stash, never
  restored.
- **Backend / cloud share links** — rejected: violates the no-server architecture.
- **Clipboard payload** — rejected as primary: manual paste on the receiver is
  error-prone and clunky, and large JSON does not survive all transports.
- **WebRTC peer-to-peer** — rejected: needs a signaling channel, i.e. a server.
- **Manifest `share_target`** — deferred (see Consequences): requires a custom
  service worker (`injectManifest` migration), a separable chunk of work.

## Decision

Share a recipe as a **single-recipe JSON file handed to the OS share sheet**:

1. **Send** via the Web Share API (`navigator.share({ files })`) with a dedicated
   payload `{ type: 'kukito-recipe', version: 1, sharedAt, recipe }`; where file
   sharing is unsupported (Firefox) or fails, fall back to downloading the same
   file. Dismissing the share sheet is silent, not an error.
2. **Receive** through layered fallbacks: manifest `file_handlers` +
   `launchQueue` launches the installed Chromium PWA on file tap; the universal
   Settings → Import picker routes recipe-share files to the same preview on
   every other platform (iOS included).
3. **Preview then persist:** the receiver sees a dedicated preview modal and
   nothing is written until "Add to Collection". On add, keep the original recipe
   `id` when free, otherwise assign a fresh one — never overwrite existing data.
4. **Strict validation before persist** with an `Invalid recipe file:` error
   prefix, covering every field the UI renders (see
   [recipe-sharing](../recipe-sharing.md#validation)).
5. **Settings / API key never enter the payload**, same secret-exclusion rule as
   ADR 0001.

Zero new dependencies: Web Share, `file_handlers`, and `launchQueue` are platform
APIs.

## Consequences

- **Native feel where the platform supports it:** Android Quick Share / Bluetooth,
  AirDrop, messaging apps — local transports work fully offline. The share sheet's
  target list is the OS's choice, not ours.
- **Platform gaps are covered by fallbacks, not feature flags:** Firefox sends via
  download; iOS receives via AirDrop → Files → Settings → Import (two taps); Safari
  desktop cannot open files in the installed PWA (no `file_handlers`) and uses the
  picker instead.
- **Two versioned external contracts now exist** (whole-kitchen envelope v1 and
  single-recipe payload v1); both use `version` as a hard gate and must evolve
  with explicit version bumps.
- **`share_target` remains deferred:** Android's "Share to Kukito" requires
  intercepting an OS POST, i.e. migrating `vite-plugin-pwa` from `generateSW` to
  `injectManifest` with a custom service worker.
- Strict scalar validation rejects hand-edited files with wrong-typed fields; this
  is deliberate — the app has no error boundary, and a persisted bad value would
  crash-loop the Recipes tab.
- QR code lives on only as a dormant stash (`stash@{0}`), not planned for
  restoration.

## Related

- [Recipe Sharing](../recipe-sharing.md) — behavior reference
- [ADR 0001 — Versioned JSON envelope](0001-versioned-json-envelope.md) — the
  whole-kitchen counterpart
