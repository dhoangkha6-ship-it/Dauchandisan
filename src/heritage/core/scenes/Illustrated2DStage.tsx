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
import {
  computeCharacterHeightPx,
  computeDepthZIndex,
  findWalkablePath,
  isSegmentWalkable,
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
  | 'NPC_DIALOGUE'
  | 'MISSION_ACTIVE'
  | 'MISSION_RESULT';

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

/**
 * V10.0 / V11.3 Reusable 2D Illustrated Environment Stage.
 * Combines full-bleed hand-painted 2D artwork + WorldScaleSystem walkable/collision polygons +
 * A* obstacle-avoidance pathfinding + perspective scaling + feet-grounded Y-depth sorting.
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
  const isMissionActive = sceneState === 'MISSION_ACTIVE';
  const effectiveDisabled = disabled || isMissionActive || sceneState === 'NPC_DIALOGUE';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageHeightPx, setStageHeightPx] = useState(640);

  const safeStart = resolveWalkablePosition(
    initialPos ?? spatial.spawnPoint,
    spatial.spawnPoint,
    spatial,
  );

  const [playerPos, setPlayerPos] = useState<Point2D>(safeStart);
  const [playerDir, setPlayerDir] = useState<Chibi2DDirection>('front');
  const [isWalking, setIsWalking] = useState(false);
  const [clickRipple, setClickRipple] = useState<{ x: number; y: number; id: number } | null>(null);

  const posRef = useRef<Point2D>(safeStart);
  const pathQueueRef = useRef<Point2D[]>([]);
  const arrivalCbRef = useRef<(() => void) | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dirRef = useRef<Chibi2DDirection>('front');
  const walkingRef = useRef(false);
  const onPlayerMoveRef = useRef(onPlayerMove);
  onPlayerMoveRef.current = onPlayerMove;

  // Keep stage height measured for exact perspective character height scaling
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 100) setStageHeightPx(h);
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const walkTo = useCallback(
    (dest: Point2D, onArrived?: () => void) => {
      const resolved = resolveWalkablePosition(dest, posRef.current, spatial);
      const dist = Math.hypot(resolved.x - posRef.current.x, resolved.y - posRef.current.y);
      if (reducedMotion || dist < 1.8) {
        posRef.current = resolved;
        pathQueueRef.current = [];
        arrivalCbRef.current = null;
        walkingRef.current = false;
        setPlayerPos(resolved);
        setIsWalking(false);
        onPlayerMoveRef.current?.(resolved, dirRef.current, false);
        onArrived?.();
        return;
      }
      const waypoints = findWalkablePath(posRef.current, resolved, spatial);
      const finalTarget = waypoints[waypoints.length - 1] ?? resolved;
      pathQueueRef.current = waypoints;
      arrivalCbRef.current = onArrived ?? null;
      setClickRipple({ x: finalTarget.x, y: finalTarget.y, id: Date.now() });
    },
    [reducedMotion, spatial],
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

  // Keyboard WASD / Arrow controls (paused & cleared during NPC_DIALOGUE / MISSION_ACTIVE)
  useEffect(() => {
    if (effectiveDisabled) {
      keysRef.current.clear();
      pathQueueRef.current = [];
      arrivalCbRef.current = null;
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

  // Smooth RAF locomotion loop with A* waypoint following & segment collision resolution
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
          const resolved = resolveWalkablePosition(candidate, posRef.current, spatial);
          const safeNext = isSegmentWalkable(posRef.current, resolved, spatial, 0.5)
            ? resolved
            : posRef.current;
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
            if (pathQueueRef.current.length === 0) {
              const cb = arrivalCbRef.current;
              arrivalCbRef.current = null;
              walkingRef.current = false;
              setIsWalking(false);
              onPlayerMoveRef.current?.(posRef.current, dirRef.current, false);
              cb?.();
            }
          } else {
            const step = Math.min(dist, speedPctPerSec * dt);
            const candidate: Point2D = {
              x: posRef.current.x + (tx / dist) * step,
              y: posRef.current.y + (ty / dist) * step,
            };
            const resolved = resolveWalkablePosition(candidate, posRef.current, spatial);
            const progressed = Math.hypot(resolved.x - posRef.current.x, resolved.y - posRef.current.y);
            const nextDir: Chibi2DDirection =
              Math.abs(tx) >= Math.abs(ty) ? (tx < 0 ? 'left' : 'right') : ty < 0 ? 'back' : 'front';

            if (progressed < 0.04) {
              // Drop blocked intermediate node or finish gracefully if near destination
              const finalGoal = pathQueueRef.current[pathQueueRef.current.length - 1];
              const distToFinal = finalGoal
                ? Math.hypot(finalGoal.x - posRef.current.x, finalGoal.y - posRef.current.y)
                : dist;
              const cb = arrivalCbRef.current;
              pathQueueRef.current = [];
              arrivalCbRef.current = null;
              walkingRef.current = false;
              setIsWalking(false);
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
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 100;
    const ny = ((e.clientY - rect.top) / rect.height) * 100;
    walkTo({ x: nx, y: ny });
  };

  const resolvedAvatar = resolveAvatarSpriteProps(playerConfig, {
    pose: playerPoseOverride ?? (isWalking ? 'walk' : 'idle'),
    direction: playerDir,
  });

  const studentSizePx = computeCharacterHeightPx(
    playerPos.y,
    stageHeightPx,
    spatial.perspective,
    false,
  );
  const studentZIndex = computeDepthZIndex(playerPos.y, 20);

  return (
    <div
      ref={stageRef}
      data-testid={testId}
      data-render-engine="V10_ILLUSTRATED_2D_STAGE"
      data-scene-state={sceneState}
      onClick={handleStageClick}
      className={`relative h-full w-full overflow-hidden select-none cursor-pointer bg-[#efe4ce] ${className}`}
    >
      {/* Full-bleed Hand-Painted 2D Scene Artwork */}
      <img
        src={backdropSrc}
        alt={backdropAlt}
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1f2c26]/14 via-transparent to-[#fff9eb]/8"
      />

      {/* V11.1 §2: Unmount ALL world actors, NPCs, hotspots & multiplayer/bubbles during MISSION_ACTIVE */}
      {!isMissionActive && (
        <>
          {/* Click-to-Walk Ground Ripple */}
          {clickRipple && !reducedMotion && (
            <span
              key={clickRipple.id}
              aria-hidden="true"
              style={{ left: `${clickRipple.x}%`, top: `${clickRipple.y}%` }}
              className="pointer-events-none absolute z-15 h-8 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F5BF53] bg-[#F5BF53]/25 animate-ping"
            />
          )}

          {/* Clean Interactive Exhibit / Landmark Hotspots (Icon-only markers, zero floating text clutter) */}
          {hotspots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              data-testid={spot.testId}
              aria-label={spot.label}
              title={spot.label}
              onClick={(e) => {
                e.stopPropagation();
                walkTo(spot.interactStandPos, spot.onInteract);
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

          {/* Y-Sorted Grounded 2D NPCs (Subtle interaction icon only, zero persistent overhead text) */}
          {npcs.map((npc) => {
            const npcHeight = computeCharacterHeightPx(
              npc.pos.y,
              stageHeightPx,
              spatial.perspective,
              npc.isAdult ?? true,
            );
            const npcZ = computeDepthZIndex(npc.pos.y, 20);
            return (
              <button
                key={npc.id}
                type="button"
                data-testid={npc.testId}
                aria-label={`Trò chuyện với ${npc.name}`}
                title={npc.role ? `${npc.name} · ${npc.role}` : npc.name}
                onClick={(e) => {
                  e.stopPropagation();
                  walkTo(npc.interactStandPos, npc.onInteract);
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
                  direction={npc.direction ?? 'front'}
                  pose={npc.pose ?? 'idle'}
                  sizePx={npcHeight}
                  showGroundShadow
                  reducedMotion={reducedMotion}
                  label={npc.name}
                />
              </button>
            );
          })}

          {/* Unified THCS Student Avatar (Feet-Grounded, Perspective Scaled, Zero Overhead Nameplate) */}
          <div
            data-testid="v10-student-avatar-actor"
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

          {/* Optional Foreground Occlusion Props (rendered above student when student stands behind splitY) */}
          {spatial.occlusionZones?.map((zone) => {
            const occludesPlayer = playerPos.y < zone.splitY;
            if (!occludesPlayer) return null;
            return (
              <div
                key={zone.id}
                aria-hidden="true"
                style={{
                  left: `${zone.bounds.x}%`,
                  top: `${zone.bounds.y}%`,
                  width: `${zone.bounds.width}%`,
                  height: `${zone.bounds.height}%`,
                  zIndex: computeDepthZIndex(zone.splitY + 2, 20),
                }}
                className="pointer-events-none absolute rounded-xl border border-[#7A5434]/20 bg-gradient-to-b from-transparent via-transparent to-[#5D3D23]/12"
              />
            );
          })}

          {children}
        </>
      )}
    </div>
  );
}
