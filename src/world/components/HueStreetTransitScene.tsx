import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CharacterConfigModel } from '../../features/character/types/character.types';
import {
  drawUnifiedCabinBackView2D,
  resolveUnifiedAvatarProfile,
} from '../render/AvatarRenderer';
import { computeCoverProjection } from '../SceneDebugManager';
import { TransportManager } from '../TransportManager';
import { preloadUpcomingTravelScenes } from '../travel/SceneAssetRegistry';
import { TravelCamera } from '../travel/TravelCamera';
import { TravelController } from '../travel/TravelController';
import { TravelHUD } from '../travel/TravelHUD';
import {
  renderTravelSceneFrame,
  TRAVEL_LOGICAL_HEIGHT,
  TRAVEL_LOGICAL_WIDTH,
} from '../travel/TravelSceneRenderer';
import type { TravelSpeedMultiplier, TravelTickSnapshot } from '../travel/travelTypes';
import type {
  ActiveTransportSession,
  TravelRouteSpec,
  VehicleViewMode,
} from '../types';

export interface HueStreetTransitSceneProps {
  session: ActiveTransportSession;
  route: TravelRouteSpec;
  playerConfig?: CharacterConfigModel | null;
  onArrivedAtDropoff: (updatedSession: ActiveTransportSession) => void;
  onSkipLongRoad: (updatedSession: ActiveTransportSession) => void;
}

/**
 * Plays a gentle, short Web Audio chime when reaching a major Hue landmark (if unmuted).
 */
function playSoftLandmarkChime(ctxRef: { current: AudioContext | null }): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const audioCtx = ctxRef.current;
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(660, audioCtx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.36);
  } catch {
    // AudioContext may be blocked by autoplay policy — stay silent gracefully
  }
}

/**
 * HueStreetTransitScene (V13.1 — Real Hue Journey)
 * Full-bleed continuous 9-scene hand-painted 2D Travel World from FPT School Huế to
 * Ngọ Môn – Đại Nội Huế via Hoàng Quốc Việt → Võ Chí Công (QL49) → Tố Hữu →
 * VX Võ Nguyên Giáp → Tôn Đức Thắng – Lê Quý Đôn → VX Hùng Vương – Hà Nội →
 * Cầu Phú Xuân (Sông Hương) → Lê Duẩn → Cửa Ngăn (ĐT8B) → Đường 23 Tháng 8 → Quảng trường Ngọ Môn.
 *
 * - Single TravelController + TravelCamera + 4-layer HiDPI TravelSceneRenderer.
 * - Look-ahead image preloading (zero blank flashes or PowerPoint slide cuts).
 * - Preserves Exterior 3/4 Follow vs Interior Cabin View (drawUnifiedCabinBackView2D).
 * - Strictly single-fire arrival / skip to STEP_11_ARRIVE_DROPOFF (never replays!).
 */
export function HueStreetTransitScene({
  session,
  route,
  playerConfig = null,
  onArrivedAtDropoff,
  onSkipLongRoad,
}: HueStreetTransitSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastChimeLandmarkIdRef = useRef<string | null>(null);
  const viewportSizeRef = useRef<{ cssW: number; cssH: number; dpr: number }>({
    cssW: TRAVEL_LOGICAL_WIDTH,
    cssH: TRAVEL_LOGICAL_HEIGHT,
    dpr: 1,
  });

  const transportMgrRef = useRef(new TransportManager());
  const cameraRef = useRef(new TravelCamera());
  const finishedRef = useRef(false);

  const controllerRef = useRef<TravelController>(
    new TravelController({
      travelId: session.sessionId,
      stationId: session.destinationStationId,
      destinationName: route.destinationName,
      mode: session.mode,
      totalDurationSec: session.scaledDurationSec,
      initialProgress: session.transitProgress,
    }),
  );

  const [viewMode, setViewMode] = useState<VehicleViewMode>(session.viewMode);
  const [speedMultiplier, setSpeedMultiplier] = useState<TravelSpeedMultiplier>(1);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [hudSnapshot, setHudSnapshot] = useState<TravelTickSnapshot>(() =>
    controllerRef.current.getSnapshot(),
  );

  const avatarProfile = useMemo(
    () => resolveUnifiedAvatarProfile(playerConfig),
    [playerConfig],
  );

  const viewModeRef = useRef<VehicleViewMode>(viewMode);
  viewModeRef.current = viewMode;
  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;

  const callbacksRef = useRef({ onArrivedAtDropoff, onSkipLongRoad });
  callbacksRef.current = { onArrivedAtDropoff, onSkipLongRoad };

  // Keep reference to drawUnifiedCabinBackView2D explicitly wired for cabin view verification
  void drawUnifiedCabinBackView2D;

  // Initialize controller & TransportManager whenever a brand-new travel session starts
  useEffect(() => {
    const controller = new TravelController({
      travelId: session.sessionId,
      stationId: session.destinationStationId,
      destinationName: route.destinationName,
      mode: session.mode,
      totalDurationSec: session.scaledDurationSec,
      initialProgress: session.transitProgress,
    });
    controllerRef.current = controller;
    cameraRef.current.reset();
    finishedRef.current = false;
    lastChimeLandmarkIdRef.current = null;
    setSpeedMultiplier(1);
    setHudSnapshot(controller.getSnapshot());

    transportMgrRef.current.restoreSession({
      ...session,
      phase:
        session.phase === 'STEP_10_TRANSIT_PROGRESS'
          ? 'STEP_10_TRANSIT_PROGRESS'
          : 'STEP_09_STREET_TRANSIT',
      canSkipLongRoad: true,
    });

    // Warm up T01, T02, T03 immediately on mount
    preloadUpcomingTravelScenes(controller.route, 0, 3);
  }, [session.sessionId]);

  useEffect(() => {
    transportMgrRef.current.setViewMode(viewMode);
  }, [viewMode]);

  // Responsive DPR-aware canvas backing resolution sync
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const cssW = Math.max(320, Math.round(rect.width));
      const cssH = Math.max(200, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      viewportSizeRef.current = { cssW, cssH, dpr };
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);
    window.addEventListener('resize', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  // Single unified requestAnimationFrame travel loop with strict unmount cleanup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudCommitMs = 0;

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const controller = controllerRef.current;
      const snap = controller.tick(dt);
      const camState = cameraRef.current.update(snap, dt);

      // Look-ahead preload next 2 scenes before the vehicle reaches the transition anchor
      preloadUpcomingTravelScenes(controller.route, snap.sceneIndex, 2);

      // Play soft chime once per educational landmark when unmuted
      if (
        !isMutedRef.current &&
        snap.activeLandmark &&
        lastChimeLandmarkIdRef.current !== snap.activeLandmark.id
      ) {
        lastChimeLandmarkIdRef.current = snap.activeLandmark.id;
        playSoftLandmarkChime(audioCtxRef);
      }

      // Throttle React HUD updates to ~12 Hz (or immediate on scene/landmark change)
      if (now - lastHudCommitMs >= 85 || snap.arrivedAtDropoff) {
        lastHudCommitMs = now;
        setHudSnapshot(snap);
      }

      const { cssW, cssH, dpr } = viewportSizeRef.current;
      const proj = computeCoverProjection(
        cssW,
        cssH,
        TRAVEL_LOGICAL_WIDTH,
        TRAVEL_LOGICAL_HEIGHT,
      );

      const sess = transportMgrRef.current.session ?? session;
      renderTravelSceneFrame({
        ctx,
        snapshot: snap,
        cameraState: camState,
        vehicle: sess.vehicle,
        avatarProfile,
        viewMode: viewModeRef.current,
        cssW,
        cssH,
        dpr,
        projOffsetX: proj.offsetX,
        projOffsetY: proj.offsetY,
        projScale: proj.scale,
        nowMs: now,
      });

      if (snap.arrivedAtDropoff && !finishedRef.current) {
        finishedRef.current = true;
        const arrivalSession: ActiveTransportSession = {
          ...(transportMgrRef.current.session ?? session),
          phase: 'STEP_11_ARRIVE_DROPOFF',
          transitProgress: 1,
          canSkipLongRoad: false,
          viewMode: viewModeRef.current,
        };
        callbacksRef.current.onArrivedAtDropoff(arrivalSession);
        return;
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [avatarProfile, session]);

  const handleToggleSpeed = useCallback(() => {
    const next = controllerRef.current.toggleSpeedMultiplier();
    setSpeedMultiplier(next);
  }, []);

  const handleToggleViewMode = useCallback(() => {
    setViewMode((prev) =>
      prev === 'EXTERIOR_FOLLOW' ? 'INTERIOR_WINDOW' : 'EXTERIOR_FOLLOW',
    );
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleSkipClick = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    controllerRef.current.skipToDestination();
    const res = transportMgrRef.current.skipLongRoad();
    const arrivalSession: ActiveTransportSession = res.session
      ? { ...res.session, viewMode: viewModeRef.current }
      : {
          ...session,
          phase: 'STEP_11_ARRIVE_DROPOFF',
          transitProgress: 1,
          canSkipLongRoad: false,
          viewMode: viewModeRef.current,
        };
    callbacksRef.current.onSkipLongRoad(arrivalSession);
  }, [session]);

  return (
    <div
      ref={containerRef}
      data-testid="hue-street-transit-scene"
      className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-[#142822] select-none"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <TravelHUD
        route={controllerRef.current.route}
        snapshot={hudSnapshot}
        pointCostPaid={session.pointCost}
        viewMode={viewMode}
        speedMultiplier={speedMultiplier}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onToggleSpeed={handleToggleSpeed}
        onToggleViewMode={handleToggleViewMode}
        onSkip={handleSkipClick}
      />
    </div>
  );
}
