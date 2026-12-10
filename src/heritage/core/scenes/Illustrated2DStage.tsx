import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import {
  ChibiSprite2D,
  type Chibi2DDirection,
  type Chibi2DPose,
  type SpriteArchetype2D,
} from '../../../components/character2d/ChibiSprite2D';
import { resolveAvatarSpriteProps } from '../../../config/CharacterAssetRegistry';
import type { CharacterConfigModel } from '../../../features/character/types/character.types';
import { useSessionStore } from '../../../stores/sessionStore';
import {
  canUseSceneDebug,
  computeCoverProjection,
  loadSceneDebugOverride,
  type CoverProjectionMetrics,
} from '../../../world/SceneDebugManager';
import { SceneDebugControlPanel } from '../../../world/components/SceneDebugOverlay';
import type { NpcInteractionLifecycle, SceneDebugOverride } from '../../../world/types';
import {
  computeCharacterHeightPx,
  computeDepthZIndex,
  computeFacingDirection2D,
  findWalkablePath,
  resolveSweptWalkableMove,
  resolveWalkablePosition,
  type Point2D,
  type SceneSpatialMetadata,
} from './WorldScaleSystem';

export interface StageNpcConfig {
  id: string;
  name: string;
  role?: string;
  archetype: SpriteArchetype2D;
  /** Foot-anchor position in 0..100% */
  pos: Point2D;
  /** Where the student stands when interacting with this NPC */
  interactStandPos: Point2D;
  direction?: Chibi2DDirection;
  pose?: Chibi2DPose;
  isAdult?: boolean;
  /** Optional subtle highlight ring */
  highlight?: boolean;
  testId?: string;
  onInteract: () => void;
}

export interface StageHotspotConfig {
  id: string;
  label: string;
  /** Visual marker position in 0..100% */
  pos: Point2D;
  /** Walkable floor spot where student walks before triggering interaction */
  interactStandPos: Point2D;
  completed?: boolean;
  active?: boolean;
  icon?: ReactNode;
  testId?: string;
  onInteract: () => void;
}

export type SceneLifecycleState =
  | 'EXPLORATION'
  | 'WORLD_EXPLORE'
  | 'NPC_APPROACH'
  | 'NPC_DIALOGUE'
  | 'MISSION_ACTIVE'
  | 'MISSION_PAUSED'
  | 'MISSION_RESULT'
  | 'MENU_OPEN';

export interface Illustrated2DStageProps {
  backdropSrc: string;
  backdropAlt: string;
  spatial: SceneSpatialMetadata;
  playerConfig: Partial<CharacterConfigModel> | null | undefined;
  /** V11.1 §2 State Machine: unmounts characters/NPCs/hotspots/bubbles & pauses movement during MISSION_ACTIVE */
  sceneState?: SceneLifecycleState;
  /** Optional externally driven position (if omitted, managed internally starting at spatial.spawnPoint) */
  initialPos?: Point2D;
  /** Programmatic walk target trigger */
  externalWalkRequest?: { target: Point2D; seq: number; onArrived?: () => void } | null;
  npcs?: readonly StageNpcConfig[];
  hotspots?: readonly StageHotspotConfig[];
  disabled?: boolean;
  reducedMotion?: boolean;
  playerPoseOverride?: Chibi2DPose | null;
  onPlayerMove?: (pos: Point2D, direction: Chibi2DDirection, isWalking: boolean) => void;
  /** Optional extra overlay rendered inside the stage (e.g. SocialAndPresenceOverlay) */
  children?: ReactNode;
  className?: string;
  testId?: string;
}

function polyToSvgPoints(poly: readonly Point2D[]): string {
  return poly.map((p) => `${p.x},${p.y}`).join(' ');
}

/**
 * V11.3.1 Reusable 2D Illustrated Environment Stage (powers HUE-01, HUE-02, etc.).
 * - Locks artwork, actors, hotspots, occlusion masks, and clicks inside an exact
 *   object-cover coordinate frame so resizing the browser NEVER drifts feet or targets.
 * - Enforces substep swept collision & A* pathfinding around tables/vitrines/pits.
 * - Enforces strict NPC interaction flow: APPROACHING_NPC -> FACING_NPC -> TALKING -> IDLE
 *   so player and NPC ALWAYS face each other BEFORE dialogue opens.
 * - Renders real artwork clip-path foreground occlusion masks & Admin-only Debug SVG.
 */
export function Illustrated2DStage({
  backdropSrc,
  backdropAlt,
  spatial,
  playerConfig,
  sceneState = 'EXPLORATION',
  initialPos,
  externalWalkRequest,
  npcs = [],
  hotspots = [],
  disabled = false,
  reducedMotion = false,
  playerPoseOverride = null,
  onPlayerMove,
  children,
  className = '',
  testId,
}: Illustrated2DStageProps) {
  const sessionRole = useSessionStore((s) => s.role);
  const allowSceneDebug = canUseSceneDebug(sessionRole);

  const isMissionActive = sceneState === 'MISSION_ACTIVE' || sceneState === 'MISSION_PAUSED' || sceneState === 'MISSION_RESULT';
  const isDialogueActive = sceneState === 'NPC_DIALOGUE';
  const isMenuOpen = sceneState === 'MENU_OPEN';
  const hideWorldCharacterLayer = isMissionActive || isDialogueActive || isMenuOpen;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageBox, setStageBox] = useState<CoverProjectionMetrics>({
    renderedWidth: 1120,
    renderedHeight: 630,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  });

  const safeStart = resolveWalkablePosition(
    initialPos ?? spatial.spawnPoint,
    spatial.spawnPoint,
    spatial,
  );

  const [playerPos, setPlayerPos] = useState<Point2D>(safeStart);
  const [playerDir, setPlayerDir] = useState<Chibi2DDirection>('front');
  const [isWalking, setIsWalking] = useState(false);
  const [interactionPhase, setInteractionPhase] = useState<NpcInteractionLifecycle>('IDLE');
  const [activeTalkingNpcId, setActiveTalkingNpcId] = useState<string | null>(null);
  const [npcFacingOverrides, setNpcFacingOverrides] = useState<Record<string, Chibi2DDirection>>({});
  const [clickRipple, setClickRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const [debugPath, setDebugPath] = useState<Point2D[]>([]);
  const [debugEnabled, setDebugEnabled] = useState(false);
  const [debugOverride, setDebugOverride] = useState<SceneDebugOverride | null>(() =>
    loadSceneDebugOverride(spatial.sceneId),
  );

  const effectiveDisabled =
    disabled ||
    isMissionActive ||
    isDialogueActive ||
    interactionPhase === 'FACING_NPC' ||
    interactionPhase === 'TALKING';

  const posRef = useRef<Point2D>(safeStart);
  const pathQueueRef = useRef<Point2D[]>([]);
  const arrivalCbRef = useRef<(() => void) | null>(null);
  const facingTimerRef = useRef<number | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dirRef = useRef<Chibi2DDirection>('front');
  const walkingRef = useRef(false);
  const onPlayerMoveRef = useRef(onPlayerMove);
  onPlayerMoveRef.current = onPlayerMove;

  // Release talking lock cleanly when external NPC dialogue closes
  useEffect(() => {
    if (!isDialogueActive && interactionPhase === 'TALKING') {
      setInteractionPhase('IDLE');
      setActiveTalkingNpcId(null);
      setNpcFacingOverrides({});
    }
  }, [isDialogueActive, interactionPhase]);

  useEffect(() => {
    setDebugOverride(loadSceneDebugOverride(spatial.sceneId));
  }, [spatial.sceneId]);

  useEffect(() => {
    return () => {
      if (facingTimerRef.current) window.clearTimeout(facingTimerRef.current);
    };
  }, []);

  // Measure container and compute exact resize-proof object-cover projection box
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const aspect = spatial.backgroundAspectRatio || 16 / 9;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        setStageBox(computeCoverProjection(rect.width, rect.height, aspect * 100, 100));
      }
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [spatial.backgroundAspectRatio]);

  const walkTo = useCallback(
    (dest: Point2D, onArrived?: () => void, phaseOnWalk: NpcInteractionLifecycle = 'WALKING') => {
      if (facingTimerRef.current) {
        window.clearTimeout(facingTimerRef.current);
        facingTimerRef.current = null;
      }
      const resolved = resolveWalkablePosition(dest, posRef.current, spatial);
      const dist = Math.hypot(resolved.x - posRef.current.x, resolved.y - posRef.current.y);
      if (reducedMotion || dist < 1.8) {
        posRef.current = resolved;
        pathQueueRef.current = [];
        arrivalCbRef.current = null;
        walkingRef.current = false;
        setDebugPath([]);
        setPlayerPos(resolved);
        setIsWalking(false);
        setInteractionPhase('IDLE');
        onPlayerMoveRef.current?.(resolved, dirRef.current, false);
        onArrived?.();
        return;
      }
      const waypoints = findWalkablePath(posRef.current, resolved, spatial);
      const finalTarget = waypoints[waypoints.length - 1] ?? resolved;
      pathQueueRef.current = waypoints;
      arrivalCbRef.current = onArrived ?? null;
      setDebugPath(waypoints);
      setInteractionPhase(phaseOnWalk);
      setClickRipple({ x: finalTarget.x, y: finalTarget.y, id: Date.now() });
    },
    [reducedMotion, spatial],
  );

  /**
   * V11.3.1 §8 — Strict NPC interaction pipeline:
   * 1. Walk via A* to valid interactStandPos (APPROACHING_NPC)
   * 2. Compute Player->NPC & NPC->Player facing vectors and turn BOTH face-to-face (FACING_NPC)
   * 3. Brief 160ms turn beat, switch to TALKING, then open dialogue!
   */
  const approachAndTalkToNpc = useCallback(
    (npc: StageNpcConfig) => {
      if (effectiveDisabled) return;
      const standTarget = resolveWalkablePosition(
        npc.interactStandPos,
        posRef.current,
        spatial,
      );
      walkTo(
        standTarget,
        () => {
          const curPos = posRef.current;
          const pFace = computeFacingDirection2D(curPos, npc.pos, dirRef.current);
          const nFace = computeFacingDirection2D(npc.pos, curPos, npc.direction ?? 'front');

          dirRef.current = pFace;
          setPlayerDir(pFace);
          setActiveTalkingNpcId(npc.id);
          setNpcFacingOverrides({ [npc.id]: nFace });
          setInteractionPhase('FACING_NPC');
          setIsWalking(false);
          onPlayerMoveRef.current?.(curPos, pFace, false);

          const openNow = () => {
            setInteractionPhase('TALKING');
            npc.onInteract();
          };

          if (reducedMotion) {
            openNow();
          } else {
            facingTimerRef.current = window.setTimeout(openNow, 160);
          }
        },
        'APPROACHING_NPC',
      );
    },
    [effectiveDisabled, reducedMotion, spatial, walkTo],
  );

  // Respond to external walk requests (e.g. Robot DẤU guide button or quest drawer)
  useEffect(() => {
    if (!externalWalkRequest) return;
    walkTo(externalWalkRequest.target, externalWalkRequest.onArrived);
  }, [externalWalkRequest, walkTo]);

  // Clear ripple gently
  useEffect(() => {
    if (!clickRipple) return;
    const t = window.setTimeout(() => setClickRipple(null), 650);
    return () => window.clearTimeout(t);
  }, [clickRipple]);

  // Keyboard WASD / Arrow controls (paused & cleared during FACING_NPC / NPC_DIALOGUE / MISSION_ACTIVE)
  useEffect(() => {
    if (effectiveDisabled) {
      keysRef.current.clear();
      pathQueueRef.current = [];
      arrivalCbRef.current = null;
      setDebugPath([]);
      if (walkingRef.current) {
        walkingRef.current = false;
        setIsWalking(false);
      }
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (effectiveDisabled) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current.add(k);
        pathQueueRef.current = [];
        arrivalCbRef.current = null;
        setDebugPath([]);
        setInteractionPhase('WALKING');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [effectiveDisabled]);

  // Smooth RAF locomotion loop with substep swept collision & A* waypoint following
  useEffect(() => {
    if (effectiveDisabled) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      if (!effectiveDisabled) {
        const keys = keysRef.current;
        let dx = 0;
        let dy = 0;
        if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
        if (keys.has('d') || keys.has('arrowright')) dx += 1;
        if (keys.has('w') || keys.has('arrowup')) dy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) dy += 1;

        const speedPctPerSec = 24;

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy) || 1;
          const candidate: Point2D = {
            x: posRef.current.x + (dx / len) * speedPctPerSec * dt,
            y: posRef.current.y + (dy / len) * speedPctPerSec * dt,
          };
          const safeNext = resolveSweptWalkableMove(posRef.current, candidate, spatial, 0.55);
          const nextDir: Chibi2DDirection =
            Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'back' : 'front';

          const moved = Math.hypot(safeNext.x - posRef.current.x, safeNext.y - posRef.current.y) > 0.02;
          posRef.current = safeNext;
          dirRef.current = nextDir;
          walkingRef.current = moved;
          setPlayerPos(safeNext);
          setPlayerDir(nextDir);
          setIsWalking(moved);
          onPlayerMoveRef.current?.(safeNext, nextDir, moved);
        } else if (pathQueueRef.current.length > 0) {
          const waypoint = pathQueueRef.current[0];
          const tx = waypoint.x - posRef.current.x;
          const ty = waypoint.y - posRef.current.y;
          const dist = Math.hypot(tx, ty);
          if (dist < 1.2) {
            posRef.current = waypoint;
            setPlayerPos(waypoint);
            pathQueueRef.current.shift();
            setDebugPath([...pathQueueRef.current]);
            if (pathQueueRef.current.length === 0) {
              const cb = arrivalCbRef.current;
              arrivalCbRef.current = null;
              walkingRef.current = false;
              setIsWalking(false);
              setInteractionPhase('IDLE');
              onPlayerMoveRef.current?.(posRef.current, dirRef.current, false);
              cb?.();
            }
          } else {
            const step = Math.min(dist, speedPctPerSec * dt);
            const candidate: Point2D = {
              x: posRef.current.x + (tx / dist) * step,
              y: posRef.current.y + (ty / dist) * step,
            };
            const resolved = resolveSweptWalkableMove(posRef.current, candidate, spatial, 0.55);
            const progressed = Math.hypot(resolved.x - posRef.current.x, resolved.y - posRef.current.y);
            const nextDir = computeFacingDirection2D(posRef.current, waypoint, dirRef.current);

            if (progressed < 0.04) {
              const finalGoal = pathQueueRef.current[pathQueueRef.current.length - 1];
              const distToFinal = finalGoal
                ? Math.hypot(finalGoal.x - posRef.current.x, finalGoal.y - posRef.current.y)
                : dist;
              const cb = arrivalCbRef.current;
              pathQueueRef.current = [];
              arrivalCbRef.current = null;
              setDebugPath([]);
              walkingRef.current = false;
              setIsWalking(false);
              setInteractionPhase('IDLE');
              if (distToFinal < 14) cb?.();
            } else {
              posRef.current = resolved;
              dirRef.current = nextDir;
              walkingRef.current = true;
              setPlayerPos(resolved);
              setPlayerDir(nextDir);
              setIsWalking(true);
              onPlayerMoveRef.current?.(resolved, nextDir, true);
            }
          }
        } else if (walkingRef.current) {
          walkingRef.current = false;
          setIsWalking(false);
          setInteractionPhase('IDLE');
          onPlayerMoveRef.current?.(posRef.current, dirRef.current, false);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [effectiveDisabled, spatial]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (effectiveDisabled) return;
    if ((e.target as HTMLElement).closest('button, [role="dialog"]')) return;
    const outerRect = stageRef.current?.getBoundingClientRect();
    if (!outerRect) return;
    // Exact resize-proof coordinate projection into cover-synced artwork frame
    const localX = e.clientX - outerRect.left - stageBox.offsetX;
    const localY = e.clientY - outerRect.top - stageBox.offsetY;
    const nx = (localX / Math.max(1, stageBox.renderedWidth)) * 100;
    const ny = (localY / Math.max(1, stageBox.renderedHeight)) * 100;
    walkTo({ x: nx, y: ny });
  };

  const resolvedPose: Chibi2DPose =
    playerPoseOverride ??
    (interactionPhase === 'TALKING' || isDialogueActive
      ? 'talk'
      : isWalking
        ? 'walk'
        : 'idle');

  const resolvedAvatar = resolveAvatarSpriteProps(playerConfig, {
    pose: resolvedPose,
    direction: playerDir,
  });

  const studentSizePx = computeCharacterHeightPx(
    playerPos.y,
    stageBox.renderedHeight,
    spatial.perspective,
    false,
    debugOverride,
  );
  const studentZIndex = computeDepthZIndex(playerPos.y, 20);

  return (
    <div
      ref={stageRef}
      data-testid={testId}
      data-render-engine="V10_ILLUSTRATED_2D_STAGE"
      data-scene-state={sceneState}
      data-interaction-phase={interactionPhase}
      onClick={handleStageClick}
      className={`relative h-full w-full overflow-hidden select-none cursor-pointer bg-[#efe4ce] ${className}`}
    >
      {/* Cover-Synced Artwork Coordinate Frame: guarantees 0px drift on any window resize! */}
      <div
        style={{
          left: `${stageBox.offsetX}px`,
          top: `${stageBox.offsetY}px`,
          width: `${stageBox.renderedWidth}px`,
          height: `${stageBox.renderedHeight}px`,
        }}
        className="absolute"
      >
        {/* Layer 1: Full-bleed Hand-Painted 2D Scene Artwork */}
        <img
          src={backdropSrc}
          alt={backdropAlt}
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-fill"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1f2c26]/14 via-transparent to-[#fff9eb]/8"
        />

        {/* V13.4: Unmount ALL WorldCharacterLayer actors, NPCs, hotspots & bubbles during NPC_DIALOGUE, MISSION_ACTIVE, and MENU_OPEN */}
        {!hideWorldCharacterLayer && (
          <div data-layer="world-character-layer" className="contents">
            {/* Click-to-Walk Ground Ripple */}
            {clickRipple && !reducedMotion && (
              <span
                key={clickRipple.id}
                aria-hidden="true"
                style={{ left: `${clickRipple.x}%`, top: `${clickRipple.y}%` }}
                className="pointer-events-none absolute z-15 h-8 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F5BF53] bg-[#F5BF53]/25 animate-ping"
              />
            )}

            {/* Layer 6: Clean Interactive Exhibit / Landmark Hotspots */}
            {hotspots.map((spot) => (
              <button
                key={spot.id}
                type="button"
                data-testid={spot.testId}
                aria-label={spot.label}
                title={spot.label}
                onClick={(e) => {
                  e.stopPropagation();
                  walkTo(spot.interactStandPos, () => {
                    const face = computeFacingDirection2D(posRef.current, spot.pos, dirRef.current);
                    dirRef.current = face;
                    setPlayerDir(face);
                    spot.onInteract();
                  });
                }}
                style={{
                  left: `${spot.pos.x}%`,
                  top: `${spot.pos.y}%`,
                  zIndex: 18,
                }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5BF53]"
              >
                <span
                  className={`relative flex h-11 w-11 items-center justify-center rounded-2xl border-2 shadow-lg transition ${
                    spot.completed
                      ? 'border-[#3B8F6C] bg-[#EDF9F2]/96 text-[#1B5742]'
                      : spot.active
                        ? 'border-[#F5BF53] bg-[#FFFBF0]/98 text-[#243A36] ring-4 ring-[#F5BF53]/45'
                        : 'border-[#DFC697] bg-[#FFFDF6]/94 text-[#28584C] hover:border-[#F5BF53]'
                  }`}
                >
                  {spot.icon ?? <Sparkles className="h-5 w-5 text-[#C87A14]" />}
                  {spot.completed && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#227A59]" />
                    </span>
                  )}
                </span>
              </button>
            ))}

            {/* Layer 4: Y-Sorted Grounded 2D NPCs (auto-faces player during FACING_NPC / TALKING) */}
            {npcs.map((npc) => {
              const npcHeight = computeCharacterHeightPx(
                npc.pos.y,
                stageBox.renderedHeight,
                spatial.perspective,
                npc.isAdult ?? true,
                debugOverride,
              );
              const npcZ = computeDepthZIndex(npc.pos.y, 20);
              const isNpcConversing =
                activeTalkingNpcId === npc.id &&
                (interactionPhase === 'FACING_NPC' ||
                  interactionPhase === 'TALKING' ||
                  isDialogueActive);
              const effectiveNpcDir =
                npcFacingOverrides[npc.id] ?? npc.direction ?? 'front';
              const effectiveNpcPose: Chibi2DPose = isNpcConversing
                ? 'talk'
                : npc.pose ?? 'idle';

              return (
                <button
                  key={npc.id}
                  type="button"
                  data-testid={npc.testId}
                  data-npc-direction={effectiveNpcDir}
                  aria-label={`Trò chuyện với ${npc.name}`}
                  title={npc.role ? `${npc.name} · ${npc.role}` : npc.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    approachAndTalkToNpc(npc);
                  }}
                  style={{
                    left: `${npc.pos.x}%`,
                    top: `${npc.pos.y}%`,
                    zIndex: npcZ,
                  }}
                  className="group absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer focus:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full border-2 shadow-md transition group-hover:scale-110 ${
                      npc.highlight
                        ? 'border-[#F8CC65] bg-[#1F4F3C] text-[#F8CC65]'
                        : 'border-[#E6CFA1] bg-[#FFFDF6]/95 text-[#C87A14]'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                  </span>
                  <ChibiSprite2D
                    archetype={npc.archetype}
                    direction={effectiveNpcDir}
                    pose={effectiveNpcPose}
                    sizePx={npcHeight}
                    showGroundShadow
                    reducedMotion={reducedMotion}
                    label={npc.name}
                  />
                </button>
              );
            })}

            {/* Layer 4: Unified THCS Student Avatar (Feet-Grounded, Perspective Scaled, Y-Sorted) */}
            <div
              data-testid="v10-student-avatar-actor"
              data-player-direction={playerDir}
              style={{
                left: `${playerPos.x}%`,
                top: `${playerPos.y}%`,
                zIndex: studentZIndex,
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
            >
              <ChibiSprite2D
                gender={resolvedAvatar.gender}
                direction={resolvedAvatar.direction}
                pose={resolvedAvatar.pose}
                outfitId={resolvedAvatar.outfitId}
                accessoryIds={resolvedAvatar.accessoryIds}
                skinToneId={resolvedAvatar.skinToneId}
                hairColorId={resolvedAvatar.hairColorId}
                faceId={resolvedAvatar.faceId}
                sizePx={studentSizePx}
                showGroundShadow
                reducedMotion={reducedMotion}
                label={playerConfig?.displayName || 'Học sinh FPT School Huế'}
              />
            </div>

            {/* Layer 5: True Artwork Clip-Path Foreground Occlusion Masks (tables/vitrines hide legs when walking behind!) */}
            {spatial.occlusionZones?.map((zone) => {
              const occludesPlayer = playerPos.y < zone.splitY;
              if (!occludesPlayer) return null;
              const topPct = Math.max(0, zone.bounds.y);
              const leftPct = Math.max(0, zone.bounds.x);
              const rightPct = Math.max(0, 100 - (zone.bounds.x + zone.bounds.width));
              const bottomPct = Math.max(0, 100 - (zone.bounds.y + zone.bounds.height));
              return (
                <img
                  key={zone.id}
                  src={backdropSrc}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  style={{
                    clipPath: `inset(${topPct}% ${rightPct}% ${bottomPct}% ${leftPct}%)`,
                    zIndex: computeDepthZIndex(zone.splitY + 2, 20),
                  }}
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />
              );
            })}

            {/* Optional Admin-Only Scene Debug SVG Overlay (NEVER visible to STUDENT accounts) */}
            {allowSceneDebug && debugEnabled && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-35 h-full w-full"
              >
                {spatial.walkablePolygons.map((poly, idx) => (
                  <polygon
                    key={`walk-${idx}`}
                    points={polyToSvgPoints(poly)}
                    fill="rgba(34,197,94,0.16)"
                    stroke="#16A34A"
                    strokeWidth="0.45"
                  />
                ))}
                {spatial.collisionPolygons.map((poly, idx) => (
                  <polygon
                    key={`col-${idx}`}
                    points={polyToSvgPoints(poly)}
                    fill="rgba(239,68,68,0.28)"
                    stroke="#DC2626"
                    strokeWidth="0.45"
                  />
                ))}
                {npcs.map((n) => (
                  <g key={`dbg-npc-${n.id}`}>
                    <line
                      x1={n.interactStandPos.x}
                      y1={n.interactStandPos.y}
                      x2={n.pos.x}
                      y2={n.pos.y}
                      stroke="#2563EB"
                      strokeWidth="0.35"
                      strokeDasharray="1,1"
                    />
                    <circle
                      cx={n.interactStandPos.x}
                      cy={n.interactStandPos.y}
                      r="1.1"
                      fill="#2563EB"
                    />
                  </g>
                ))}
                {debugPath.length > 0 && (
                  <polyline
                    points={`${playerPos.x},${playerPos.y} ${polyToSvgPoints(debugPath)}`}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="0.55"
                  />
                )}
                <circle
                  cx={spatial.spawnPoint.x}
                  cy={spatial.spawnPoint.y}
                  r="1.1"
                  fill="#7C3AED"
                />
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="1.35"
                  fill="rgba(234,88,12,0.35)"
                  stroke="#EA580C"
                  strokeWidth="0.45"
                />
              </svg>
            )}

            {children}
          </div>
        )}
      </div>

      {/* Admin-Only Scene Debug Calibration Panel */}
      {allowSceneDebug && !isMissionActive && (
        <SceneDebugControlPanel
          sceneId={spatial.sceneId}
          sceneName={spatial.sceneName}
          scaleConfig={{
            baseCharacterScale: spatial.perspective.baseCharacterScale ?? 1,
            farScale: spatial.perspective.farScale ?? 0.92,
            nearScale: spatial.perspective.nearScale ?? 1.08,
          }}
          override={debugOverride}
          enabled={debugEnabled}
          onToggle={() => setDebugEnabled((v) => !v)}
          onChangeOverride={setDebugOverride}
        />
      )}
    </div>
  );
}
