import { create } from 'zustand';
import type { ToastItem } from '../components/ui/Toast';

export type GraphicsQuality = 'low' | 'balanced' | 'high';

export interface ActiveDialogue {
  speakerName: string;
  speakerRole?: string;
  text: string;
}

export interface AudioSettings {
  masterMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export interface UIState {
  activeModalId: string | null;
  isLoading: boolean;
  loadingMessage: string | null;
  activeDialogue: ActiveDialogue | null;
  notifications: ToastItem[];
  audioSettings: AudioSettings;
  reducedMotion: boolean;
  graphicsQuality: GraphicsQuality;
  isTransitioningScene: boolean;

  openModal: (modalId: string) => void;
  closeModal: () => void;
  setLoading: (loading: boolean, message?: string | null) => void;
  setDialogue: (dialogue: ActiveDialogue | null) => void;
  pushNotification: (toast: Omit<ToastItem, 'id'>) => void;
  dismissNotification: (id: string) => void;
  updateAudioSettings: (patch: Partial<AudioSettings>) => void;
  setReducedMotion: (reduced: boolean) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setSceneTransitioning: (transitioning: boolean) => void;
}

export const useUIStore = create<UIState>()((set) => ({
  activeModalId: null,
  isLoading: false,
  loadingMessage: null,
  activeDialogue: null,
  notifications: [],
  audioSettings: {
    masterMuted: false,
    musicVolume: 0.6,
    sfxVolume: 0.8,
  },
  reducedMotion: false,
  graphicsQuality: 'balanced',
  isTransitioningScene: false,

  openModal: (modalId) => set({ activeModalId: modalId }),
  closeModal: () => set({ activeModalId: null }),
  setLoading: (isLoading, loadingMessage = null) => set({ isLoading, loadingMessage }),
  setDialogue: (activeDialogue) => set({ activeDialogue }),
  pushNotification: (toast) =>
    set((state) => ({
      notifications: [
        ...state.notifications,
        { ...toast, id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
      ],
    })),
  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
  updateAudioSettings: (patch) =>
    set((state) => ({ audioSettings: { ...state.audioSettings, ...patch } })),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setSceneTransitioning: (isTransitioningScene) => set({ isTransitioningScene }),
}));
