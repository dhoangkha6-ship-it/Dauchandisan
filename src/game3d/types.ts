/**
 * V19.0 Unified First-Person 3D Game Engine — Core Type Definitions
 * Data-driven scene specification supporting FPT School Huế and all 8+ Heritage Stations.
 */

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface AabbCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Optional category for semantic debugging (WALL, WATER, DOOR_LOCKED, FURNITURE, BUILDING, NPC) */
  kind: 'WALL' | 'WATER' | 'DOOR_LOCKED' | 'FURNITURE' | 'BUILDING' | 'NPC';
}

export interface WorldPortalDef {
  id: string;
  label: string;
  promptAction: string;
  position: Vec3Tuple;
  radius: number;
  targetSceneId?: string;
  targetRoute?: string;
}

export interface WorldInteractableDef {
  id: string;
  kind: 'NPC' | 'MISSION' | 'SERVICE' | 'DOOR' | 'EXHIBIT' | 'VEHICLE_PICKUP' | 'INFO';
  label: string;
  promptText: string;
  position: Vec3Tuple;
  interactionRadius: number;
  accentColor?: string;
  badgeText?: string;
  completed?: boolean;
  locked?: boolean;
  /** Optional authentic photograph URL from src/dauchandisan/ */
  photoUrl?: string;
  /** Optional metadata passed back on [E] / click interaction */
  payload?: Record<string, string>;
}

export interface WorldNpcDef {
  id: string;
  name: string;
  roleLabel: string;
  archetype:
    | 'TEACHER'
    | 'LIBRARIAN'
    | 'GUARD'
    | 'STUDENT_PEER'
    | 'ROBOT_DAU'
    | 'HERITAGE_GUIDE'
    | 'ARTISAN'
    | 'VENDOR';
  position: Vec3Tuple;
  facingYaw: number;
  outfitColor: number;
  accentColor: number;
  interactableId: string;
}

export interface PhotoExhibitDef {
  id: string;
  title: string;
  caption: string;
  photoUrl: string;
  position: Vec3Tuple;
  rotationY: number;
  width: number;
  height: number;
  interactableId?: string;
}

export interface GameWorldSceneDef {
  sceneId: string;
  title: string;
  subtitle: string;
  environmentType: 'INDOOR_SCHOOL' | 'OUTDOOR_CAMPUS' | 'IMPERIAL_CITY' | 'HERITAGE_OUTDOOR' | 'HERITAGE_INDOOR' | 'RIVERFRONT' | 'MANGROVE';
  spawnPoint: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch?: number;
  };
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  skyColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  colliders: AabbCollider[];
  npcs: WorldNpcDef[];
  interactables: WorldInteractableDef[];
  exhibits: PhotoExhibitDef[];
  portals: WorldPortalDef[];
}

export type FirstPersonHandItem = 'NONE' | 'PASSPORT' | 'WATER_BOTTLE' | 'DRINKING_WATER' | 'MAP';

export interface FirstPersonSettings {
  fov: number; // 70 - 85 degrees
  reducedMotion: boolean;
  mouseSensitivity: number;
  graphicsQuality: 'LOW' | 'MEDIUM' | 'HIGH';
  audioMuted: boolean;
}

export const DEFAULT_FIRST_PERSON_SETTINGS: FirstPersonSettings = {
  fov: 76,
  reducedMotion: false,
  mouseSensitivity: 1.0,
  graphicsQuality: 'MEDIUM',
  audioMuted: false,
};

export interface PlayerSpatialSnapshot {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  speed: number;
  aimedInteractableId: string | null;
  aimedPrompt: string | null;
  aimedLabel: string | null;
  aimedDistance: number | null;
}

const SETTINGS_STORAGE_KEY = 'dcds_v19_fp_settings';

export function loadFirstPersonSettings(): FirstPersonSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_FIRST_PERSON_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_FIRST_PERSON_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<FirstPersonSettings>;
    return {
      fov: Math.min(85, Math.max(70, Number(parsed.fov) || DEFAULT_FIRST_PERSON_SETTINGS.fov)),
      reducedMotion: Boolean(parsed.reducedMotion),
      mouseSensitivity: Math.min(2.2, Math.max(0.4, Number(parsed.mouseSensitivity) || 1.0)),
      graphicsQuality:
        parsed.graphicsQuality === 'LOW' || parsed.graphicsQuality === 'HIGH'
          ? parsed.graphicsQuality
          : 'MEDIUM',
      audioMuted: Boolean(parsed.audioMuted),
    };
  } catch {
    return { ...DEFAULT_FIRST_PERSON_SETTINGS };
  }
}

export function saveFirstPersonSettings(next: FirstPersonSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
