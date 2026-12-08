/**
 * Master Prompt V5.0 — Tactile Game Feedback Audio Helper.
 * Uses subtle procedural Web Audio chimes ONLY when audio is explicitly enabled by the student.
 * Never auto-plays unmuted sound, never uses stressful countdown buzzers.
 */

export type HeritageFeedbackKind =
  | 'DISCOVER'
  | 'CORRECT'
  | 'SNAP'
  | 'HINT'
  | 'COMPLETE'
  | 'STAMP';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

function playNotes(notes: Array<{ freq: number; delay: number; dur: number; gain: number }>) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const baseTime = ctx.currentTime;
  for (const n of notes) {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.freq, baseTime + n.delay);
    gainNode.gain.setValueAtTime(0.0001, baseTime + n.delay);
    gainNode.gain.exponentialRampToValueAtTime(n.gain, baseTime + n.delay + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, baseTime + n.delay + n.dur);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(baseTime + n.delay);
    osc.stop(baseTime + n.delay + n.dur + 0.02);
  }
}

export function playHeritageFeedbackTone(
  kind: HeritageFeedbackKind,
  audioEnabled = false,
): void {
  if (!audioEnabled) return;
  switch (kind) {
    case 'DISCOVER':
      playNotes([
        { freq: 523.25, delay: 0, dur: 0.14, gain: 0.06 },
        { freq: 659.25, delay: 0.08, dur: 0.18, gain: 0.07 },
      ]);
      break;
    case 'SNAP':
      playNotes([{ freq: 440, delay: 0, dur: 0.09, gain: 0.05 }]);
      break;
    case 'CORRECT':
      playNotes([
        { freq: 587.33, delay: 0, dur: 0.12, gain: 0.06 },
        { freq: 783.99, delay: 0.09, dur: 0.22, gain: 0.07 },
      ]);
      break;
    case 'HINT':
      playNotes([{ freq: 392.0, delay: 0, dur: 0.15, gain: 0.04 }]);
      break;
    case 'COMPLETE':
      playNotes([
        { freq: 523.25, delay: 0, dur: 0.14, gain: 0.06 },
        { freq: 659.25, delay: 0.1, dur: 0.14, gain: 0.06 },
        { freq: 783.99, delay: 0.2, dur: 0.28, gain: 0.08 },
      ]);
      break;
    case 'STAMP':
      playNotes([
        { freq: 440, delay: 0, dur: 0.12, gain: 0.07 },
        { freq: 554.37, delay: 0.1, dur: 0.14, gain: 0.07 },
        { freq: 659.25, delay: 0.2, dur: 0.16, gain: 0.07 },
        { freq: 880, delay: 0.32, dur: 0.38, gain: 0.08 },
      ]);
      break;
  }
}
