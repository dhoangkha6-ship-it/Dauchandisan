import { isDevelopmentModePermitted } from '../../domain/policies/journeyPolicies';

const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env ?? {};
const isDevRuntime = Boolean(metaEnv.DEV);
const envDevFlag = typeof metaEnv.VITE_ENABLE_DEV_MODE === 'string' ? metaEnv.VITE_ENABLE_DEV_MODE : undefined;

export const APP_CONFIG = {
  appName: 'DẤU CHÂN DI SẢN',
  appEnglishName: 'HERITAGE FOOTPRINTS',
  tagline: 'Mỗi dấu chân – Một câu chuyện – Một di sản.',
  pilotUnit: 'FPT School Huế',
  currentPhase: 'PHASE 01 — SYSTEM FOUNDATION',
  /**
   * Development Mode is strictly for routing & layout inspection prior to Phase 14 backend integration.
   * Automatically disabled when running production builds (import.meta.env.DEV === false).
   */
  isDevModeEnabled: isDevelopmentModePermitted(isDevRuntime, envDevFlag),
} as const;
