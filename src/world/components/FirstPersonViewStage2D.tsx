import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Eye,
  Images,
  Map as MapIcon,
  X,
} from 'lucide-react';
import type { V21FirstPersonViewpoint } from '../v21AssetPipeline';
import { SceneTransitionManager } from '../../game/core/SceneTransitionManager';
import {
  renderSpatialWorldFrame,
  type RenderableHitTarget,
} from '../../game/rendering/PerspectiveWorldRenderer';
import {
  renderThreeQuarterWorldFrame,
  unprojectThreeQuarterClickToWorld,
  type PlayerAvatarAppearance2D,
} from '../../game/rendering/ThreeQuarterWorldRenderer';
import { useCharacterStore } from '../../stores/characterStore';
import {
  findNearestSpatialInteractable,
  LivingNPCStateMachine,
  resolveSpatialMovement,
  unprojectFloorClickToWorld,
  type NearbyInteractiveMatch,
  type SpatialPlayerState,
  type WorldSceneBlueprint,
} from '../../game/world/SpatialWorldEngine';
import { getWorldBlueprint } from '../../game/world/WorldSceneBlueprints';

export interface FirstPersonHotspot2D {
  id: string;
  viewpointId?: string;
  label: string;
  subtitle?: string;
  xPct: number;
  yPct: number;
  kind: 'npc' | 'mission' | 'portal' | 'landmark' | 'service' | 'transport';
  completed?: boolean;
  highlighted?: boolean;
  avatarUrl?: string;
  badgeText?: string;
}

export interface FirstPersonViewStage2DProps {
  stageTestId?: string;
  sceneKey?: string;
  locationTitle: string;
  locationSubtitle?: string;
  viewpoints: readonly V21FirstPersonViewpoint[];
  initialViewpointId?: string;
  hotspots: readonly FirstPersonHotspot2D[];
  reducedMotion?: boolean;
  controlsDisabled?: boolean;
  floorplanImageUrl?: string;
  floorplanTitle?: string;
  onHotspotSelect: (hotspotId: string) => void;
  onViewpointChange?: (viewpointId: string) => void;
}

function inferSceneKey(
  explicitKey: string | undefined,
  locationTitle: string,
  viewpoints: readonly V21FirstPersonViewpoint[],
): string {
  if (explicitKey) return explicitKey;
  const firstId = viewpoints[0]?.id ?? '';
  const combined = `${locationTitle} ${firstId}`.toLowerCase();
  if (combined.includes('thư viện') || combined.includes('library')) return 'fpt_library';
  if (combined.includes('sân trường') || combined.includes('campus') || combined.includes('cổng fpt')) {
    return 'fpt_campus';
  }
  if (combined.includes('sảnh') || combined.includes('lobby')) return 'fpt_lobby';
  if (combined.includes('cửa ngăn') || combined.includes('phố dịch vụ')) return 'dai_noi_street';
  if (combined.includes('phú diên') || combined.includes('h01') || combined.includes('hue-01') || combined.includes('trạm 01')) {
    return 'HUE-01';
  }
  if (combined.includes('huyền trân') || combined.includes('h02') || combined.includes('hue-02') || combined.includes('trạm 02')) {
    return 'HUE-02';
  }
  if (combined.includes('đại nội') || combined.includes('ngọ môn') || combined.includes('h03') || combined.includes('hue-03') || combined.includes('trạm 03')) {
    return 'HUE-03';
  }
  if (combined.includes('hồ chí minh') || combined.includes('dấu chân người đi trước') || combined.includes('h04') || combined.includes('hue-04') || combined.includes('trạm 04')) {
    return 'HUE-04';
  }
  if (combined.includes('làng sình') || combined.includes('h05') || combined.includes('hue-05') || combined.includes('trạm 05')) {
    return 'HUE-05';
  }
  if (combined.includes('tòa khâm') || combined.includes('thanh âm') || combined.includes('ca huế') || combined.includes('h06') || combined.includes('hue-06') || combined.includes('trạm 06')) {
    return 'HUE-06';
  }
  if (combined.includes('rú chá') || combined.includes('tam giang') || combined.includes('thiên nhiên') || combined.includes('h07') || combined.includes('hue-07') || combined.includes('trạm 07')) {
    return 'HUE-07';
  }
  if (combined.includes('thương bạc') || combined.includes('đương đại') || combined.includes('hôm nay') || combined.includes('h08') || combined.includes('hue-08') || combined.includes('trạm 08')) {
    return 'HUE-08';
  }
  return 'fpt_lobby';
}

/**
 * MASTER PROMPT V24.0 (§04, §09, §10, §11, §12, §22, §26) — True 60 FPS Canvas 2D
 * First-Person Spatial World Engine!
 *
 * Replaces static-image `<img />` stages with a real walkable HTML5 Canvas 2D world:
 * - True world-meter coordinates, swept obstacle collision (impossible to walk through desks/walls/water)
 * - Autonomous Living NPC State Machine (patrol, browse, sit, work, turn to face student)
 * - Perspective ground-plane projection, architectural props, real-time corner minimap
 * - WASD / Arrow walking, pointer drag-to-look, click-on-floor walk-to, [E] interact
 * - Environment-motivated doorway/archway transitions via SceneTransitionManager
 * - Optional Reference Archival Photo Gallery drawer for real user-provided photographs
 */
export function FirstPersonViewStage2D({
  stageTestId = 'first-person-view-stage-2d',
  sceneKey,
  locationTitle,
  locationSubtitle,
  viewpoints,
  initialViewpointId,
  hotspots,
  reducedMotion = false,
  controlsDisabled = false,
  floorplanImageUrl,
  floorplanTitle = 'Sơ đồ khu vực',
  onHotspotSelect,
  onViewpointChange,
}: FirstPersonViewStage2DProps) {
  const resolvedSceneKey = useMemo(
    () => inferSceneKey(sceneKey, locationTitle, viewpoints),
    [sceneKey, locationTitle, viewpoints],
  );

  // Merge caller's dynamic hotspots cleanly onto the spatial blueprint so every station's missions/portals work!
  const blueprint: WorldSceneBlueprint = useMemo(() => {
    const base = getWorldBlueprint(resolvedSceneKey);
    const activeVp = viewpoints.find((v) => v.id === initialViewpointId) ?? viewpoints[0];
    const mappedHotspots = new Set<string>([
      ...base.objects.map((o) => o.hotspotId).filter(Boolean) as string[],
      ...base.portals.map((p) => p.hotspotId),
      ...base.npcs.map((n) => n.hotspotId).filter(Boolean) as string[],
    ]);

    // Bind unmapped portal/transport hotspots onto existing blueprint portals instead of spawning duplicate buildings!
    const updatedPortals = base.portals.map((p) => ({ ...p }));
    const usedPortalIdx = new Set<number>();
    const unmappedHotspots = hotspots.filter((h) => !mappedHotspots.has(h.id));
    const remainingForKiosks: typeof unmappedHotspots = [];

    for (const h of unmappedHotspots) {
      if (h.kind === 'portal' || h.kind === 'transport') {
        const freeIdx = updatedPortals.findIndex(
          (p, i) => !usedPortalIdx.has(i) && !hotspots.some((other) => other.id === p.hotspotId),
        );
        if (freeIdx >= 0) {
          usedPortalIdx.add(freeIdx);
          updatedPortals[freeIdx] = {
            ...updatedPortals[freeIdx],
            hotspotId: h.id,
            label: h.label,
            subtitle: h.subtitle ?? updatedPortals[freeIdx].subtitle,
          };
          continue;
        }
        // Skip spawning giant buildings for redundant indoor portal shortcuts (already in bottom quick-action strip)
        if (base.theme.isIndoor) continue;
      }
      remainingForKiosks.push(h);
    }

    const extraObjects = remainingForKiosks
      .filter((h) => {
        if (h.kind === 'npc') return false;
        const lower = h.label.trim().toLowerCase();
        return !base.npcs.some((npc) => npc.name.trim().toLowerCase() === lower);
      })
      .slice(0, 4)
      .map((h, idx) => {
        const side = idx % 2 === 0 ? -1 : 1;
        const row = Math.floor(idx / 2);
        const ox = Math.max(2.8, Math.min(base.widthM - 2.8, base.widthM * 0.5 + side * (base.widthM * 0.24)));
        const oz = Math.max(4.0, Math.min(base.depthM - 4.5, base.depthM * 0.44 + row * 2.8));
        return {
          id: `dynamic_kiosk_${h.id}`,
          label: h.label,
          kind: 'DISPLAY_CASE' as const,
          x: Number(ox.toFixed(2)),
          z: Number(oz.toFixed(2)),
          widthM: 1.3,
          depthM: 0.9,
          heightM: 1.05,
          solid: false,
          primaryColor: h.completed ? '#166534' : h.highlighted ? '#164E3F' : '#6B4226',
          accentColor: h.completed ? '#34D399' : '#F5C451',
          hotspotId: h.id,
          interactionRadiusM: 3.8,
          badgeText: h.badgeText,
        };
      });

    return {
      ...base,
      referenceVistaUrl: activeVp?.imageUrl ?? base.referenceVistaUrl,
      objects: [...base.objects, ...extraObjects],
      portals: updatedPortals,
    };
  }, [resolvedSceneKey, viewpoints, initialViewpointId, hotspots]);

  const [activeViewpointId, setActiveViewpointId] = useState<string>(
    () => initialViewpointId ?? viewpoints[0]?.id ?? 'default',
  );
  const [cameraPerspective, setCameraPerspective] = useState<'THREE_QUARTER_RPG' | 'FIRST_PERSON'>('THREE_QUARTER_RPG');
  const cameraPerspectiveRef = useRef(cameraPerspective);
  cameraPerspectiveRef.current = cameraPerspective;
  const charDisplayName = useCharacterStore((s) => s.displayName);
  const charGender = useCharacterStore((s) => s.gender);
  const charAppearance = useCharacterStore((s) => s.appearance);
  const charOutfitId = useCharacterStore((s) => s.outfitId);
  const charAccessories = useCharacterStore((s) => s.accessories);
  const playerAvatarRef = useRef<PlayerAvatarAppearance2D>({
    displayName: 'Học sinh',
    gender: 'FEMALE',
    skinColor: '#F5CBA7',
    hairColor: '#2B1B17',
    shirtColor: '#F26F1D',
    pantsColor: '#1E293B',
  });
  playerAvatarRef.current = useMemo<PlayerAvatarAppearance2D>(() => {
    const skinMap: Record<string, string> = {
      skin_porcelain: '#FDE3CE',
      skin_natural: '#F5CBA7',
      skin_warm: '#E8B288',
      skin_tan: '#D29468',
    };
    const hairMap: Record<string, string> = {
      hair_obsidian: '#1C1917',
      hair_dark_espresso: '#3B2314',
      hair_chestnut: '#6B3E26',
      hair_auburn: '#8C3B2B',
      hair_indigo: '#1E3A5F',
    };
    const outfitId = charOutfitId || 'uniform_default';
    const isAoDai = outfitId.includes('aodai') || outfitId.includes('ao_dai');
    const aoDaiColorMap: Record<string, string> = {
      aodai_hue_purple: '#7E22CE',
      outfit_ao_dai_purple: '#7653A8',
      outfit_ao_dai_hue: '#7653A8',
      aodai_white: '#F8FAFC',
      outfit_ao_dai_white: '#FCFCF9',
      aodai_jade: '#0D9488',
      outfit_ao_dai_mint: '#68B89A',
      aodai_crimson: '#B91C1C',
      outfit_ao_dai_red: '#B91C1C',
      aodai_gold: '#D97706',
    };
    const hasConicalHat = (charAccessories ?? []).some(
      (id: string) => id.includes('non_la') || id.includes('hat'),
    );
    const skinToneId = charAppearance?.skinToneId ?? 'skin_natural';
    const hairColorId = charAppearance?.hairColorId ?? 'hair_dark_espresso';
    const hairStyleId = charAppearance?.hairStyleId ?? (charGender === 'FEMALE' ? 'hair_long_straight' : 'hair_short_neat');
    return {
      displayName: charDisplayName || 'Học sinh',
      gender: charGender === 'MALE' ? 'MALE' : 'FEMALE',
      skinColor: skinMap[skinToneId] ?? '#F5CBA7',
      hairColor: hairMap[hairColorId] ?? '#2B1B17',
      hairStyleId,
      shirtColor: outfitId === 'casual_teal' ? '#0D9488' : outfitId === 'outfit_white_shirt' ? '#F8FAFC' : '#F26F1D',
      pantsColor: '#1E293B',
      hasAoDai: isAoDai,
      aoDaiColor: aoDaiColorMap[outfitId] ?? '#7653A8',
      hasConicalHat,
    };
  }, [charDisplayName, charGender, charAppearance, charOutfitId, charAccessories]);
  const [floorplanOpen, setFloorplanOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [headingDeg, setHeadingDeg] = useState(0);
  const [nearbyMatch, setNearbyMatch] = useState<NearbyInteractiveMatch | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const vistaImgRef = useRef<HTMLImageElement | HTMLCanvasElement | null>(null);
  const hitTargetsRef = useRef<RenderableHitTarget[]>([]);
  const walkRippleRef = useRef<{ x: number; z: number; startedAt: number } | null>(null);
  const dragStateRef = useRef<{ startX: number; startYaw: number; moved: boolean } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const npcMachineRef = useRef<LivingNPCStateMachine>(new LivingNPCStateMachine());
  const transitionMgrRef = useRef<SceneTransitionManager>(new SceneTransitionManager());
  const playerRef = useRef<SpatialPlayerState>({
    x: blueprint.spawn.x,
    z: blueprint.spawn.z,
    yawRad: blueprint.spawnYawRad,
    eyeHeightM: 1.48,
    speedMps: 4.1,
    isMoving: false,
    walkDistanceM: 0,
    bobOffsetPx: 0,
    walkTarget: null,
  });

  // Keep latest props in refs so 60 FPS Canvas loop NEVER tears down on HUD updates!
  const blueprintRef = useRef(blueprint);
  blueprintRef.current = blueprint;
  const controlsDisabledRef = useRef(controlsDisabled);
  controlsDisabledRef.current = controlsDisabled;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const hotspotsRef = useRef(hotspots);
  hotspotsRef.current = hotspots;
  const onHotspotSelectRef = useRef(onHotspotSelect);
  onHotspotSelectRef.current = onHotspotSelect;

  // Reset player, release stale input locks & living NPCs when switching world sceneKey
  useEffect(() => {
    keysRef.current.clear();
    transitionMgrRef.current = new SceneTransitionManager();
    playerRef.current = {
      x: blueprint.spawn.x,
      z: blueprint.spawn.z,
      yawRad: blueprint.spawnYawRad,
      eyeHeightM: 1.48,
      speedMps: 4.1,
      isMoving: false,
      walkDistanceM: 0,
      bobOffsetPx: 0,
      walkTarget: null,
    };
    npcMachineRef.current.loadFromScene(blueprint);
    setHeadingDeg(0);
    setNearbyMatch(null);
  }, [resolvedSceneKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync active viewpoint & preload real reference vista image
  const activeViewpoint = useMemo(
    () => viewpoints.find((v) => v.id === activeViewpointId) ?? viewpoints[0],
    [viewpoints, activeViewpointId],
  );

  useEffect(() => {
    const src = activeViewpoint?.imageUrl ?? blueprint.referenceVistaUrl;
    if (!src) {
      vistaImgRef.current = null;
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled) return;
      try {
        const off = document.createElement('canvas');
        const targetW = 960;
        const targetH = Math.max(240, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * targetW));
        off.width = targetW;
        off.height = Math.min(540, targetH);
        const octx = off.getContext('2d');
        if (octx) {
          octx.drawImage(img, 0, 0, off.width, off.height);
          vistaImgRef.current = off;
          return;
        }
      } catch {
        // Fallback to raw image element
      }
      vistaImgRef.current = img;
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [activeViewpoint?.imageUrl, blueprint.referenceVistaUrl]);

  const triggerInteraction = useCallback((hotspotId: string, label?: string, kind?: 'NPC' | 'OBJECT' | 'PORTAL') => {
    const isPortalLike =
      kind === 'PORTAL' || hotspotId.startsWith('portal_') || hotspotId === '03D_CUA_NGAN';

    if (kind === 'NPC') {
      npcMachineRef.current.setTalkingNpc(hotspotId, {
        x: playerRef.current.x,
        z: playerRef.current.z,
      });
    }

    if (isPortalLike) {
      transitionMgrRef.current.trigger({
        key: hotspotId,
        kind: hotspotId === '03D_CUA_NGAN' ? 'ARCHWAY_PASS' : 'DOOR_WALK',
        label: label ?? 'Đang chuyển không gian...',
        durationMs: 420,
        onSwap: () => {
          onHotspotSelectRef.current(hotspotId);
        },
      });
    } else {
      onHotspotSelectRef.current(hotspotId);
    }
  }, []);

  // Unified Keyboard Input (WASD / Arrow / E / Esc) using physical e.code so Vietnamese IME (VIE/Telex) never blocks movement!
  useEffect(() => {
    const mapMoveKey = (e: KeyboardEvent): string | null => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          return 'w';
        case 'KeyS':
        case 'ArrowDown':
          return 's';
        case 'KeyA':
        case 'ArrowLeft':
          return 'a';
        case 'KeyD':
        case 'ArrowRight':
          return 'd';
        default: {
          const k = e.key.toLowerCase();
          if (k === 'w' || k === 'arrowup') return 'w';
          if (k === 's' || k === 'arrowdown') return 's';
          if (k === 'a' || k === 'arrowleft') return 'a';
          if (k === 'd' || k === 'arrowright') return 'd';
          return null;
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsDisabledRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const moveKey = mapMoveKey(e);
      if (moveKey) {
        e.preventDefault();
        keysRef.current.add(moveKey);
        playerRef.current.walkTarget = null;
      } else if (e.code === 'KeyE' || e.key.toLowerCase() === 'e' || (e.key === 'Enter' && tag !== 'BUTTON')) {
        const near = findNearestSpatialInteractable(
          { x: playerRef.current.x, z: playerRef.current.z },
          blueprintRef.current,
          npcMachineRef.current.npcs,
          3.8,
        );
        if (near) {
          e.preventDefault();
          triggerInteraction(near.hotspotId, near.label, near.kind);
        } else {
          const primary = hotspotsRef.current.find((h) => h.highlighted) ?? hotspotsRef.current[0];
          if (primary) {
            e.preventDefault();
            triggerInteraction(primary.id, primary.label, primary.kind === 'portal' ? 'PORTAL' : 'OBJECT');
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const moveKey = mapMoveKey(e);
      if (moveKey) keysRef.current.delete(moveKey);
      keysRef.current.delete(e.key.toLowerCase());
    };

    const clearKeys = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, [triggerInteraction]);

  // Isolated 60 FPS requestAnimationFrame Canvas Game Loop (ZERO React setState at 60Hz!)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHeadingPublished = 0;
    let lastNearbyId: string | null = null;

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cssW = Math.max(320, Math.round(rect.width));
      const cssH = Math.max(300, Math.round(rect.height));
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
    };

    resizeCanvas();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resizeCanvas) : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);

    let lastRenderTs = 0;

    const frame = (now: number) => {
      const playerActive =
        keysRef.current.size > 0 ||
        Boolean(playerRef.current.walkTarget) ||
        transitionMgrRef.current.isInputLocked() ||
        Boolean(dragStateRef.current);
      const minIntervalMs = controlsDisabledRef.current
        ? 450
        : playerActive
          ? 16
          : 42;
      if (lastRenderTs > 0 && now - lastRenderTs < minIntervalMs) {
        rafId = window.requestAnimationFrame(frame);
        return;
      }
      lastRenderTs = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const scene = blueprintRef.current;
      const player = playerRef.current;
      const transitionState = transitionMgrRef.current.update(dt * 1000);

      // 1. Update player movement & collision (only when input unlocked)
      if (!controlsDisabledRef.current && !transitionState.inputLocked) {
        const keys = keysRef.current;
        let desiredX = player.x;
        let desiredZ = player.z;
        let movedThisFrame = false;

        if (cameraPerspectiveRef.current === 'THREE_QUARTER_RPG') {
          let moveX = 0;
          let moveZ = 0;
          if (keys.has('w') || keys.has('arrowup')) moveZ -= 1;
          if (keys.has('s') || keys.has('arrowdown')) moveZ += 1;
          if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
          if (keys.has('d') || keys.has('arrowright')) moveX += 1;

          if (moveX !== 0 || moveZ !== 0) {
            const len = Math.hypot(moveX, moveZ);
            desiredX += (moveX / len) * player.speedMps * dt;
            desiredZ += (moveZ / len) * player.speedMps * dt;
            player.yawRad = Math.atan2(moveZ, moveX);
            movedThisFrame = true;
          } else if (player.walkTarget) {
            const dx = player.walkTarget.x - player.x;
            const dz = player.walkTarget.z - player.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.28) {
              player.walkTarget = null;
            } else {
              const step = Math.min(dist, player.speedMps * dt);
              desiredX = player.x + (dx / dist) * step;
              desiredZ = player.z + (dz / dist) * step;
              player.yawRad = Math.atan2(dz, dx);
              movedThisFrame = true;
            }
          }
        } else {
          const turnSpeed = 1.95;
          if (keys.has('a') || keys.has('arrowleft')) player.yawRad -= turnSpeed * dt;
          if (keys.has('d') || keys.has('arrowright')) player.yawRad += turnSpeed * dt;

          let forwardInput = 0;
          if (keys.has('w') || keys.has('arrowup')) forwardInput += 1;
          if (keys.has('s') || keys.has('arrowdown')) forwardInput -= 1;

          if (forwardInput !== 0) {
            desiredX += Math.cos(player.yawRad) * forwardInput * player.speedMps * dt;
            desiredZ += Math.sin(player.yawRad) * forwardInput * player.speedMps * dt;
            movedThisFrame = true;
          } else if (player.walkTarget) {
            const dx = player.walkTarget.x - player.x;
            const dz = player.walkTarget.z - player.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.28) {
              player.walkTarget = null;
            } else {
              const step = Math.min(dist, player.speedMps * dt);
              desiredX = player.x + (dx / dist) * step;
              desiredZ = player.z + (dz / dist) * step;
              const targetYaw = Math.atan2(dz, dx);
              let diff = targetYaw - player.yawRad;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              player.yawRad += diff * Math.min(1, dt * 6);
              movedThisFrame = true;
            }
          }
        }

        if (movedThisFrame) {
          const res = resolveSpatialMovement(
            { x: player.x, z: player.z },
            { x: desiredX, z: desiredZ },
            scene,
            0.42,
          );
          const actualStep = Math.hypot(res.pos.x - player.x, res.pos.z - player.z);
          player.x = res.pos.x;
          player.z = res.pos.z;
          player.isMoving = actualStep > 0.002;
          if (res.blocked && actualStep < 0.005) {
            player.walkTarget = null;
          }
          if (player.isMoving && !reducedMotionRef.current) {
            player.walkDistanceM += actualStep;
            player.bobOffsetPx = Math.sin(player.walkDistanceM * 4.4) * 4.2;
          }
        } else {
          player.isMoving = false;
          player.bobOffsetPx *= 0.82;
        }
      }

      // 2. Update Autonomous Living NPCs
      npcMachineRef.current.update(dt, { x: player.x, z: player.z }, scene);

      // 3. Find nearest interactable
      const near = findNearestSpatialInteractable(
        { x: player.x, z: player.z },
        scene,
        npcMachineRef.current.npcs,
        3.8,
      );

      // Publish discrete HUD changes only when integer heading or nearby ID changes!
      const deg = Math.round((((player.yawRad + Math.PI / 2) * 180) / Math.PI + 360) % 360);
      if (Math.abs(deg - lastHeadingPublished) >= 3) {
        lastHeadingPublished = deg;
        setHeadingDeg(deg);
      }
      const nextNearId = near?.id ?? null;
      if (nextNearId !== lastNearbyId) {
        lastNearbyId = nextNearId;
        setNearbyMatch(near);
      }

      // 4. Render HiDPI Canvas 2D Frame
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(1.5, window.devicePixelRatio || 1);
          const cssW = canvas.width / dpr;
          const cssH = canvas.height / dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'medium';

          hitTargetsRef.current =
            cameraPerspectiveRef.current === 'THREE_QUARTER_RPG'
              ? renderThreeQuarterWorldFrame({
                  ctx,
                  w: cssW,
                  h: cssH,
                  scene,
                  player,
                  playerAvatar: playerAvatarRef.current,
                  npcs: npcMachineRef.current.npcs,
                  nearbyMatch: near,
                  transition: transitionState,
                  nowMs: now,
                  walkRipple: walkRippleRef.current,
                  highlightedHotspotIds: hotspotsRef.current.filter((h) => h.highlighted).map((h) => h.id),
                  completedHotspotIds: hotspotsRef.current.filter((h) => h.completed).map((h) => h.id),
                })
              : renderSpatialWorldFrame({
                  ctx,
                  w: cssW,
                  h: cssH,
                  scene,
                  player,
                  npcs: npcMachineRef.current.npcs,
                  vistaImage: vistaImgRef.current,
                  nearbyMatch: near,
                  transition: transitionState,
                  nowMs: now,
                  walkRipple: walkRippleRef.current,
                  highlightedHotspotIds: hotspotsRef.current.filter((h) => h.highlighted).map((h) => h.id),
                  completedHotspotIds: hotspotsRef.current.filter((h) => h.completed).map((h) => h.id),
                });
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  // Pointer drag-to-look + click on interactive object/NPC/portal OR click-on-floor walk-to!
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (controlsDisabled) return;
    setIsDragging(true);
    dragStateRef.current = {
      startX: e.clientX,
      startYaw: playerRef.current.yawRad,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 5) dragStateRef.current.moved = true;
    if (dragStateRef.current.moved) {
      playerRef.current.yawRad = dragStateRef.current.startYaw - dx * 0.0042;
      playerRef.current.walkTarget = null;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
    setIsDragging(false);
    if (!drag || drag.moved || controlsDisabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    // 1. Check direct hit on projected NPC, Object, or Portal
    for (let i = hitTargetsRef.current.length - 1; i >= 0; i -= 1) {
      const hit = hitTargetsRef.current[i];
      if (Math.hypot(cx - hit.screenX, cy - hit.screenY) <= hit.radiusPx) {
        triggerInteraction(hit.hotspotId, hit.label, hit.kind);
        return;
      }
    }

    // 2. Otherwise unproject floor click into world meters & walk smoothly there!
    const target =
      cameraPerspectiveRef.current === 'THREE_QUARTER_RPG'
        ? unprojectThreeQuarterClickToWorld(cx, cy, rect.width, rect.height, blueprintRef.current, playerRef.current)
        : unprojectFloorClickToWorld(cx, cy, playerRef.current, rect.width, rect.height);
    if (target) {
      playerRef.current.walkTarget = target;
      walkRippleRef.current = { x: target.x, z: target.z, startedAt: performance.now() };
    }
  };

  const nudgeStep = (dir: 1 | -1) => {
    const p = playerRef.current;
    const res = resolveSpatialMovement(
      { x: p.x, z: p.z },
      {
        x: p.x + Math.cos(p.yawRad) * dir * 1.15,
        z: p.z + Math.sin(p.yawRad) * dir * 1.15,
      },
      blueprintRef.current,
      0.42,
    );
    p.x = res.pos.x;
    p.z = res.pos.z;
    p.walkTarget = null;
  };

  const nudgeTurn = (deltaRad: number) => {
    playerRef.current.yawRad += deltaRad;
    playerRef.current.walkTarget = null;
  };

  const selectViewpoint = (vpId: string) => {
    setActiveViewpointId(vpId);
    onViewpointChange?.(vpId);
  };

  const quickActionHotspots = useMemo(
    () => hotspots.filter((h) => !h.viewpointId || h.viewpointId === activeViewpoint?.id).slice(0, 5),
    [hotspots, activeViewpoint?.id],
  );

  return (
    <div
      ref={containerRef}
      data-testid={stageTestId}
      data-fp-viewpoint={activeViewpoint?.id ?? 'none'}
      data-fp-viewport-locked="true"
      data-v24-engine="spatial-canvas-2d"
      data-v24-scene-key={resolvedSceneKey}
      className="relative h-full w-full overflow-hidden bg-[#102620] select-none"
    >
      {/* ==================== TRUE 60 FPS CANVAS 2D FIRST-PERSON WORLD ==================== */}
      <canvas
        ref={canvasRef}
        data-testid={`${stageTestId}-canvas`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragStateRef.current = null;
          setIsDragging(false);
        }}
        className={`block h-full w-full ${isDragging ? 'cursor-grabbing' : 'cursor-pointer'}`}
      />

      {/* ==================== BOTTOM SPATIAL HUD & CONTROLS ==================== */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-end justify-between gap-2">
        <div className="pointer-events-auto flex max-w-2xl flex-col gap-1.5 rounded-2xl border border-[#DFC793]/75 bg-[#102E25]/92 px-3.5 py-2.5 text-[#FFFDF5] shadow-xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              data-testid="v28-camera-mode-toggle"
              onClick={() =>
                setCameraPerspective((prev) =>
                  prev === 'THREE_QUARTER_RPG' ? 'FIRST_PERSON' : 'THREE_QUARTER_RPG',
                )
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#F5C451]/60 bg-[#184437] px-2 py-0.5 font-extrabold text-[#F5C451] transition hover:bg-[#1F5646]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{cameraPerspective === 'THREE_QUARTER_RPG' ? '2D RPG 3/4' : 'Góc nhìn 1'}</span>
            </button>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span className="inline-flex items-center gap-1 font-bold text-[#DCEBE5]">
              <Compass className="h-3.5 w-3.5 text-[#F5C451]" aria-hidden="true" />
              <span>{blueprint.title}</span>
              <span className="tabular-nums opacity-80">· {headingDeg}°</span>
            </span>
            {locationSubtitle && (
              <span className="hidden max-w-[220px] truncate text-[11px] text-[#B7D3C9] xl:inline">
                · {locationSubtitle}
              </span>
            )}
          </div>

          <p className="text-[11px] font-medium text-[#D9EAE3]">
            WASD / Mũi tên đi bộ · Kéo chuột xoay góc nhìn · Chạm sàn để bước tới · Phím E tương tác
          </p>

          {/* Accessible quick-interact strip for nearby missions/NPCs/portals */}
          {quickActionHotspots.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {quickActionHotspots.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  data-testid={`fp-hotspot-${spot.id}`}
                  onClick={() =>
                    triggerInteraction(
                      spot.id,
                      spot.label,
                      spot.kind === 'portal' ? 'PORTAL' : spot.kind === 'npc' ? 'NPC' : 'OBJECT',
                    )
                  }
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                    spot.completed
                      ? 'bg-[#14532D] text-[#D1FAE5] hover:bg-[#166534]'
                      : spot.highlighted
                        ? 'bg-[#F5C451] text-[#14332A] hover:bg-[#F7CF6E]'
                        : 'bg-[#1A4336] text-[#DCEBE5] hover:bg-[#235747]'
                  }`}
                >
                  {spot.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Utility Controls: lifted above bottom-right Social button so zero overlap occurs */}
        <div className="pointer-events-auto mb-12 flex flex-wrap items-center gap-2 sm:mb-14">
          {nearbyMatch && (
            <button
              type="button"
              data-testid="fp-interact-nearby-btn"
              onClick={() => triggerInteraction(nearbyMatch.hotspotId, nearbyMatch.label, nearbyMatch.kind)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F9DF9F] bg-[#E59819] px-3.5 text-xs font-black text-[#152B23] shadow-lg hover:bg-[#F2AD32]"
            >
              <span>[E] {nearbyMatch.label}</span>
            </button>
          )}

          {viewpoints.length > 0 && (
            <button
              type="button"
              data-testid="fp-gallery-toggle-btn"
              onClick={() => setGalleryOpen((v) => !v)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFC793]/75 bg-[#102E25]/92 px-3 text-xs font-extrabold text-[#FFFDF5] shadow-lg hover:bg-[#194437]"
            >
              <Images className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
              <span>Tư liệu thực tế ({viewpoints.length})</span>
            </button>
          )}

          {floorplanImageUrl && (
            <button
              type="button"
              data-testid="fp-floorplan-toggle-btn"
              onClick={() => setFloorplanOpen((v) => !v)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DFC793]/75 bg-[#102E25]/92 px-3 text-xs font-extrabold text-[#FFFDF5] shadow-lg hover:bg-[#194437]"
            >
              <MapIcon className="h-4 w-4 text-[#F5C451]" aria-hidden="true" />
              <span>{floorplanTitle}</span>
            </button>
          )}

          <div
            aria-label="Điều khiển bước đi góc nhìn thứ nhất"
            className="hidden items-center gap-1 rounded-xl border border-[#DFC793]/65 bg-[#102E25]/92 p-1 text-[#FFFDF5] shadow-lg sm:flex"
          >
            <button
              type="button"
              aria-label="Quay trái"
              onClick={() => nudgeTurn(-0.24)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#1A4336] hover:bg-[#255D4C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Bước tới"
              onClick={() => nudgeStep(1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#1A4336] hover:bg-[#255D4C]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Bước lùi"
              onClick={() => nudgeStep(-1)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#1A4336] hover:bg-[#255D4C]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Quay phải"
              onClick={() => nudgeTurn(0.24)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#1A4336] hover:bg-[#255D4C]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ==================== REFERENCE ARCHIVAL PHOTO GALLERY DRAWER ==================== */}
      {galleryOpen && activeViewpoint && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ảnh tư liệu thực tế địa điểm"
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#091914]/78 p-4"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#D9A74A] bg-[#FFFDF7] text-[#17382E] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADDC0] px-4 py-3">
              <div>
                <p className="text-sm font-black">{activeViewpoint.label}</p>
                <p className="text-xs font-semibold text-[#556B63]">{activeViewpoint.description}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng ảnh tư liệu"
                onClick={() => setGalleryOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#F1E6CE] text-[#17382E] hover:bg-[#E4D3B1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3">
              <img
                src={activeViewpoint.imageUrl}
                alt={activeViewpoint.label}
                className="max-h-[52vh] w-full rounded-xl border border-[#E5D7B8] object-cover"
              />
              {viewpoints.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {viewpoints.map((vp, idx) => (
                    <button
                      key={vp.id}
                      type="button"
                      data-testid={`fp-viewpoint-tab-${vp.id}`}
                      onClick={() => selectViewpoint(vp.id)}
                      className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                        vp.id === activeViewpoint.id
                          ? 'bg-[#164E3F] text-[#FFFDF5]'
                          : 'bg-[#F1E6CE] text-[#17382E] hover:bg-[#E5D3AD]'
                      }`}
                    >
                      {idx + 1}. {vp.shortLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== FLOORPLAN OVERLAY MODAL ==================== */}
      {floorplanOpen && floorplanImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={floorplanTitle}
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#091914]/78 p-4"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#D9A74A] bg-[#FFFDF7] text-[#17382E] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EADDC0] px-4 py-3">
              <div>
                <p className="text-sm font-black">{floorplanTitle}</p>
                <p className="text-xs font-semibold text-[#556B63]">Vị trí hiện tại: {blueprint.title}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng sơ đồ"
                onClick={() => setFloorplanOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#F1E6CE] text-[#17382E] hover:bg-[#E4D3B1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3">
              <img
                src={floorplanImageUrl}
                alt={floorplanTitle}
                className="max-h-[62vh] w-full rounded-xl border border-[#E5D7B8] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
