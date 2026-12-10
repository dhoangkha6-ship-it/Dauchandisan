/**
 * V13.4 — Canonical SceneMode State Machine & Layer Isolation Policy.
 *
 * Single source of truth controlling:
 * - Whether WorldCharacterLayer (player world sprite + NPC world sprites) renders
 * - Whether NPC Dialogue portrait renders inside OverlayRoot
 * - Whether World movement controls (WASD / Arrow / click-to-move) are active
 *
 * Eliminates conflicting per-component booleans that previously allowed world sprites
 * to overlap DialogueModal, MissionStage, and Menu overlays.
 */

export type SceneMode =
  | 'WORLD_EXPLORE'
  | 'NPC_APPROACH'
  | 'NPC_DIALOGUE'
  | 'MISSION_ACTIVE'
  | 'MISSION_PAUSED'
  | 'MISSION_RESULT'
  | 'TRAVEL'
  | 'MENU_OPEN';

export interface SceneModeRenderPolicy {
  mode: SceneMode;
  /** Render full-body world player sprite inside GameWorld */
  showWorldPlayer: boolean;
  /** Render full-body world NPC sprites inside GameWorld */
  showWorldNpcs: boolean;
  /** Render world hotspots, multiplayer peers, and world speech bubbles */
  showWorldInteractables: boolean;
  /** Show bust NPC portrait inside isolated DialogueModal (OverlayRoot) */
  showDialoguePortrait: boolean;
  /** Allow world keyboard/pointer movement */
  worldInputEnabled: boolean;
  /** Pause world character animation/movement loop */
  pauseWorldMovement: boolean;
}

export const SCENE_MODE_POLICIES: Readonly<Record<SceneMode, SceneModeRenderPolicy>> = {
  WORLD_EXPLORE: {
    mode: 'WORLD_EXPLORE',
    showWorldPlayer: true,
    showWorldNpcs: true,
    showWorldInteractables: true,
    showDialoguePortrait: false,
    worldInputEnabled: true,
    pauseWorldMovement: false,
  },
  NPC_APPROACH: {
    mode: 'NPC_APPROACH',
    showWorldPlayer: true,
    showWorldNpcs: true,
    showWorldInteractables: true,
    showDialoguePortrait: false,
    worldInputEnabled: true,
    pauseWorldMovement: false,
  },
  NPC_DIALOGUE: {
    mode: 'NPC_DIALOGUE',
    showWorldPlayer: false,
    showWorldNpcs: false,
    showWorldInteractables: false,
    showDialoguePortrait: true,
    worldInputEnabled: false,
    pauseWorldMovement: true,
  },
  MISSION_ACTIVE: {
    mode: 'MISSION_ACTIVE',
    showWorldPlayer: false,
    showWorldNpcs: false,
    showWorldInteractables: false,
    showDialoguePortrait: false,
    worldInputEnabled: false,
    pauseWorldMovement: true,
  },
  MISSION_PAUSED: {
    mode: 'MISSION_PAUSED',
    showWorldPlayer: false,
    showWorldNpcs: false,
    showWorldInteractables: false,
    showDialoguePortrait: false,
    worldInputEnabled: false,
    pauseWorldMovement: true,
  },
  MISSION_RESULT: {
    mode: 'MISSION_RESULT',
    showWorldPlayer: false,
    showWorldNpcs: false,
    showWorldInteractables: false,
    showDialoguePortrait: true,
    worldInputEnabled: false,
    pauseWorldMovement: true,
  },
  TRAVEL: {
    mode: 'TRAVEL',
    showWorldPlayer: true, // Vehicle-mounted via unified AvatarRenderer inside TravelSceneRenderer
    showWorldNpcs: false,
    showWorldInteractables: false,
    showDialoguePortrait: false,
    worldInputEnabled: false,
    pauseWorldMovement: false,
  },
  MENU_OPEN: {
    mode: 'MENU_OPEN',
    showWorldPlayer: false,
    showWorldNpcs: false,
    showWorldInteractables: false,
    showDialoguePortrait: false,
    worldInputEnabled: false,
    pauseWorldMovement: true,
  },
};

export function getSceneModePolicy(mode: SceneMode): SceneModeRenderPolicy {
  return SCENE_MODE_POLICIES[mode];
}

export function shouldRenderWorldCharacters(mode: SceneMode): boolean {
  const policy = SCENE_MODE_POLICIES[mode];
  return policy.showWorldPlayer || policy.showWorldNpcs;
}

export interface SceneModeInputFlags {
  isTraveling?: boolean;
  isMissionActive?: boolean;
  isMissionPaused?: boolean;
  isMissionResult?: boolean;
  isDialogueOpen?: boolean;
  isApproachingNpc?: boolean;
  isMenuOpen?: boolean;
}

/**
 * Deterministic priority resolver converting scene state flags into ONE canonical SceneMode.
 * Highest isolation priority first: MISSION_ACTIVE -> TRAVEL -> NPC_DIALOGUE -> MENU_OPEN -> NPC_APPROACH -> WORLD_EXPLORE.
 */
export function resolveSceneMode(flags: SceneModeInputFlags): SceneMode {
  if (flags.isMissionActive) return 'MISSION_ACTIVE';
  if (flags.isMissionPaused) return 'MISSION_PAUSED';
  if (flags.isMissionResult) return 'MISSION_RESULT';
  if (flags.isTraveling) return 'TRAVEL';
  if (flags.isDialogueOpen) return 'NPC_DIALOGUE';
  if (flags.isMenuOpen) return 'MENU_OPEN';
  if (flags.isApproachingNpc) return 'NPC_APPROACH';
  return 'WORLD_EXPLORE';
}
