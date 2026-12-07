import type { AudioChannelSettings } from '../../shared/types/heritageGameplay.types';

export type HeritageAudioCue =
  | 'INTERACT'
  | 'DISCOVERY'
  | 'OBJECTIVE_DONE'
  | 'MINIGAME_SUCCESS'
  | 'MINIGAME_RETRY'
  | 'STAMP_SEAL';

export const DEFAULT_AUDIO_CHANNELS: AudioChannelSettings = {
  muted: false,
  music: 0.45,
  environment: 0.5,
  effects: 0.65,
  voice: 0.75,
};

const STORAGE_KEY = 'dcds_heritage_audio_channels_v1';

/**
 * Phase 09 §39: Independent Audio & Sound Engine.
 * - Separate volume controls for Music, Environment, Effects, Voice + Mute toggle.
 * - Strictly respects browser autoplay policy (AudioContext initialized only after user gesture).
 * - Uses gentle procedural Web Audio chimes (zero copyrighted audio files, zero external 404s).
 * - Never mandatory for completing any quest or minigame.
 */
export class HeritageAudioEngine {
  private settings: AudioChannelSettings = { ...DEFAULT_AUDIO_CHANNELS };
  private ctx: AudioContext | null = null;

  constructor() {
    this.loadSettings();
  }

  public getSettings(): AudioChannelSettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<AudioChannelSettings>): AudioChannelSettings {
    this.settings = {
      muted: patch.muted ?? this.settings.muted,
      music: clamp01(patch.music ?? this.settings.music),
      environment: clamp01(patch.environment ?? this.settings.environment),
      effects: clamp01(patch.effects ?? this.settings.effects),
      voice: clamp01(patch.voice ?? this.settings.voice),
    };
    this.persistSettings();
    return this.getSettings();
  }

  public playCue(cue: HeritageAudioCue): void {
    if (this.settings.muted || this.settings.effects <= 0.01) return;
    if (typeof window === 'undefined') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      const gainLevel = Math.min(0.18, this.settings.effects * 0.16);
      const notes = cueNotes(cue);

      notes.forEach(([freq, offset, dur]) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = cue === 'STAMP_SEAL' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(gainLevel, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      });
    } catch {
      // Audio playback must never break gameplay
    }
  }

  public dispose(): void {
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }

  private loadSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AudioChannelSettings>;
      this.settings = {
        muted: Boolean(parsed.muted),
        music: clamp01(Number(parsed.music ?? DEFAULT_AUDIO_CHANNELS.music)),
        environment: clamp01(Number(parsed.environment ?? DEFAULT_AUDIO_CHANNELS.environment)),
        effects: clamp01(Number(parsed.effects ?? DEFAULT_AUDIO_CHANNELS.effects)),
        voice: clamp01(Number(parsed.voice ?? DEFAULT_AUDIO_CHANNELS.voice)),
      };
    } catch {
      // Ignore storage read failures
    }
  }

  private persistSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage write failures
    }
  }
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Math.max(0, Math.min(1, v));
}

function cueNotes(cue: HeritageAudioCue): Array<[number, number, number]> {
  switch (cue) {
    case 'INTERACT':
      return [[523.25, 0, 0.12]];
    case 'DISCOVERY':
      return [
        [523.25, 0, 0.12],
        [659.25, 0.09, 0.18],
      ];
    case 'OBJECTIVE_DONE':
      return [
        [587.33, 0, 0.11],
        [783.99, 0.1, 0.2],
      ];
    case 'MINIGAME_SUCCESS':
      return [
        [523.25, 0, 0.12],
        [659.25, 0.1, 0.12],
        [783.99, 0.2, 0.26],
      ];
    case 'MINIGAME_RETRY':
      return [
        [392.0, 0, 0.14],
        [349.23, 0.12, 0.18],
      ];
    case 'STAMP_SEAL':
      return [
        [293.66, 0, 0.16],
        [440.0, 0.12, 0.18],
        [587.33, 0.26, 0.36],
      ];
  }
}
