import { useCallback, useEffect, useRef, useState } from 'react';
import { hasApprovedAudioAssets, WELCOME_CONFIG } from '../config/welcome.config';
import { useUIStore } from '../../../stores/uiStore';

const WELCOME_AUDIO_STORAGE_KEY = 'dcds-welcome-audio-pref';

export interface WelcomeAudioState {
  hasAudioAssets: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  toggleAudio: () => void;
}

/**
 * Audio controller hook for SC-01 Welcome Screen (Section 13).
 * - Never auto-plays audio without explicit user interaction.
 * - Defaults strictly to silent when audio assets are absent (zero fake "playing" status).
 * - Persists user mute preference and cleans up audio playback when leaving SC-01.
 */
export function useWelcomeAudioController(): WelcomeAudioState {
  const hasAudioAssets = hasApprovedAudioAssets();
  const masterMuted = useUIStore((s) => s.audioSettings.masterMuted);
  const musicVolume = useUIStore((s) => s.audioSettings.musicVolume);
  const updateAudioSettings = useUIStore((s) => s.updateAudioSettings);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Sync persisted audio preference on mount; enforce silent state when assets are missing
  useEffect(() => {
    if (!hasAudioAssets) {
      setIsPlaying(false);
      return;
    }

    try {
      const saved = window.localStorage.getItem(WELCOME_AUDIO_STORAGE_KEY);
      if (saved === 'muted') {
        updateAudioSettings({ masterMuted: true });
      }
    } catch {
      // Storage may be unavailable in restricted contexts
    }
  }, [hasAudioAssets, updateAudioSettings]);

  // Keep real HTMLAudioElement volume synchronized and always stop on unmount
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, musicVolume));
    }
  }, [musicVolume]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
    };
  }, []);

  const toggleAudio = useCallback(() => {
    const ambientUrl = WELCOME_CONFIG.audioAssets.ambientTrackPath;
    if (!hasAudioAssets || !ambientUrl) {
      setIsPlaying(false);
      return;
    }

    if (!audioRef.current) {
      const audio = new Audio(ambientUrl);
      audio.loop = true;
      audio.volume = Math.max(0, Math.min(1, musicVolume));
      audioRef.current = audio;
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      updateAudioSettings({ masterMuted: true });
      try {
        window.localStorage.setItem(WELCOME_AUDIO_STORAGE_KEY, 'muted');
      } catch {
        // Ignore storage write failure
      }
      return;
    }

    updateAudioSettings({ masterMuted: false });
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
        try {
          window.localStorage.setItem(WELCOME_AUDIO_STORAGE_KEY, 'unmuted');
        } catch {
          // Ignore storage write failure
        }
      })
      .catch(() => {
        setIsPlaying(false);
      });
  }, [hasAudioAssets, isPlaying, musicVolume, updateAudioSettings]);

  return {
    hasAudioAssets,
    isPlaying: hasAudioAssets && isPlaying,
    isMuted: !hasAudioAssets || masterMuted || !isPlaying,
    toggleAudio,
  };
}
