# Phase 2 — Recipe Sharing: Alternative Options (2026-10-04)

## Why QR was abandoned

User review verdict: the QR image for a real recipe is visually "so complex" (dense
high-version modules), and the capacity ceiling is fundamental — QR tops out at
2,953 bytes (EC level L, version 40), so full recipes only barely fit after
byte-payload compression fixes, and a *short* QR (short code/URL) would require a
backend server to resolve — which violates the no-backend architecture.

## Platform reality check (verified via MDN / caniuse / W3C, 2026-10-04)

- **Web Bluetooth cannot connect two browsers.** The API is central (GATT client)
  only — there is no peripheral/advertising mode in any browser (open WebBluetoothCG
  issue #484, never implemented). Safari (macOS/iOS) and Firefox do not ship Web
  Bluetooth at all. Phone↔phone Bluetooth file transfer from a PWA is **impossible**.
- **Web NFC** is tag read/write only — not phone↔phone.
- **No raw sockets / mDNS in browsers** — true LAN peer discovery is impossible
  without an app-level helper.
- **Web Share API (sending files)**: `navigator.share({files})` /
  `navigator.canShare({files})` supported in Chrome/Edge (89+), Safari 14+, and
  **Safari on iOS 14+** (~93% global caniuse usage). Firefox desktop does NOT
  support file sharing → runtime `canShare` gate + fallback required.
- **Receiving**: `share_target` (manifest) works only on installed Chromium PWAs
  (Chrome Android 76+, Edge desktop, Samsung Internet) — **not iOS, not Safari,
  not Firefox**; requires POST + multipart + service-worker handling (our SW is
  Workbox `generateSW` → would need `injectManifest` for custom logic).
  `file_handlers` + `launchQueue` is likewise Chromium-only (Manifest Incubations,
  "limited availability").
- **WebRTC** is supported everywhere, but connection setup requires exchanging SDP
  (offer/answer) — i.e. a signaling/rendezvous channel: own server, public
  infrastructure, or manual copy-paste.

## Options

### Option A — Native share sheet file transfer (Web Share API) ⭐ recommended

- **Send**: "Share" button on RecipeCard / RecipeDetail → build a small
  single-recipe JSON `File` → `navigator.share({ files })` → OS share sheet.
  On Android this lists **Quick Share** (which itself runs over Bluetooth/Wi-Fi
  Direct — the ad-hoc experience requested), Bluetooth, messaging, Drive, email…
  On iOS/macOS it lists **AirDrop**, Messages, Mail, etc. Local targets work
  fully offline; online targets are the user's free choice.
- **Receive**:
  - Android/Chromium installed PWA: `share_target` (POST) → SW caches file →
    opens a single-recipe preview (reuses Phase 1 validation).
  - Tapping a received `.json`: `file_handlers` + `launchQueue` (Chromium) →
    same preview.
  - iOS / desktop fallback: file lands in Files/Downloads → existing
    **Settings → Import** file picker (2 taps, already shipped).
- **Reuses**: Phase 1 envelope/validation/merge machinery; Phase 2 stash's Share
  buttons remain relevant (the QR modal is what gets replaced).
- **Effort**: LOW–MED (send path low; `share_target` adds MED — needs Workbox
  `injectManifest` strategy).
- **Caveats**: Firefox desktop falls back to download; iOS cannot auto-receive
  (no share_target) — manual import step; single-recipe payload vs full-envelope
  preview is an open design point (reusing envelope v1 = zero new parsing code).

### Option B — Clipboard / manual payload (micro-fallback)

- "Copy recipe payload" (compressed JSON or base64) → user relays it themselves
  (email to self, messaging) → "Paste to import" box.
- Works everywhere, zero infra, trivial effort. Note: clipboard is per-device —
  this is really "hand the text to any channel the user already has".
- Weak UX; best as a fallback alongside A, not a headline feature.

### Option C — WebRTC peer-to-peer (room-code pairing)

- True direct device-to-device DataChannel transfer once connected (fast on LAN,
  no data cost). Pairing: both devices enter/see a short room code.
- **The hard part is signaling** (SDP exchange), which needs internet:
  - **C1 — own signaling server/TURN**: new backend → violates no-backend
    architecture; ADR-level decision + ops cost.
  - **C2 — public infrastructure** (e.g. Trystero-style signaling over public
    BitTorrent trackers / MQTT / Nostr relays): no server of *ours*, but requires
    internet during pairing, third-party dependency, and NAT failures may need
    TURN (which is again infrastructure).
- Fully offline pairing (both devices, no internet, no server) is **not possible
  in a browser**.
- Effort HIGH (ICE/NAT/TURN, connection UI, timeouts, security of room codes).

### Option D — Native app shell (Capacitor) for true ad-hoc radio

- Wrapping the PWA (Capacitor) unlocks: Android Nearby/Quick Share intents,
  **iOS Multipeer Connectivity** (genuine offline device-to-device),
  WiFi Direct — exactly the "ad-hoc bluetooth / AirDrop-like" native behavior.
- Requires abandoning the pure-PWA constraint: build pipeline, app-store or
  sideload distribution, store review. Effort HIGH (new toolchain), best treated
  as a separate architectural decision (ADR) if radio-level ad-hoc becomes a
  hard requirement.

### Considered & rejected (platform-blocked)

- Direct browser Bluetooth/NFC/LAN-socket transfer — impossible (facts above).
- QR with short code/URL — needs a backend resolver.
- QR full recipe — abandoned by user (complexity + capacity).

## Comparison

| Option | Offline device-to-device | Our backend | Cross-platform | Complexity | UX |
|---|---|---|---|---|---|
| A — share-sheet file | ✅ (Quick Share/AirDrop/BT targets) | ❌ none | send ~all; receive auto on Android/Chromium, manual iOS/desktop | LOW–MED | ★★★★ |
| B — clipboard payload | ✅ | ❌ none | universal | TRIVIAL | ★★ |
| C — WebRTC P2P | ⚠️ pairing needs internet | ❌ (C2) / ❌ new server (C1) | good | HIGH | ★★★ |
| D — native shell | ✅ true radio | ❌ none | needs native builds | HIGH | ★★★★★ |

## Recommendation

**Phase 2 v2 = Option A** (it delivers exactly the requested Quick Share / AirDrop
experience *through* the OS share sheet, stays offline & backend-free, and reuses
the proven Phase 1 import pipeline), **plus Option B** as an optional micro-fallback.
Defer WebRTC unless real-world use shows the share sheet is insufficient; treat a
native shell as a separate future ADR if radio-level transfer becomes a hard
requirement.

## Open questions (for the user)

1. Direction: A / B / C / D or combinations?
2. Fate of the QR stash (`stash@{0}`): drop it, keep it dormant, or keep QR later
   as a visual fallback?
3. Single-recipe share payload: reuse the v1 envelope (zero new parser, preview
   shows 4 counts with 3 empty) or a dedicated single-recipe format (new small
   parser + dedicated preview)?
4. Priority platforms for the receive flow (Android-first? iOS manual import OK?).
