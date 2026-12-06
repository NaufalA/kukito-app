/**
 * Zero-dependency, offline-safe kitchen timer alert using the Web Audio API.
 * Synthesizes a pleasant two-phrase ascending chime without external audio files.
 */

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new Ctor();
  }
  return sharedAudioContext;
}

/**
 * Call inside a user click gesture (e.g. starting a timer) so mobile browsers
 * unlock AudioContext playback before the countdown finishes.
 */
export function unlockTimerAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Audio unavailable; visual alert and toast still work.
  }
}

/** Plays a warm 3-note chime repeated twice (~1.3s total) and optionally vibrates. */
export function playTimerChime(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([200, 100, 200, 100, 300]);
    }
  } catch {
    // Ignore vibration errors.
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    // Two gentle ascending chimes: C6 -> E6 -> G6, pause, C6 -> E6 -> G6
    const notes: [number, number][] = [
      [1046.5, 0.0],
      [1318.5, 0.14],
      [1568.0, 0.28],
      [1046.5, 0.72],
      [1318.5, 0.86],
      [1568.0, 1.0],
    ];

    for (const [freq, offset] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.22, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.36);
    }
  } catch {
    // Ignore Web Audio failures in restricted environments.
  }
}

/** Fires a native browser notification only if permission was already granted. */
export function notifyTimerFinished(recipeTitle: string): void {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Kukito! Timer Done', {
        body: `Kitchen timer finished for ${recipeTitle}.`,
      });
    }
  } catch {
    // Notifications not supported or blocked in this context.
  }
}
