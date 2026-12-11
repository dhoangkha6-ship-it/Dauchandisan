import { FastForward, MapPin, Pause, Play, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CharacterConfigModel } from '../features/character/types/character.types';
import type { ActiveTransportSession, TransportModeId, TravelRouteSpec } from '../world/types';
import { createMaterialBank, createSignPlaqueMesh, disposeMaterialBank } from './materials';
import { type RoadWaypoint3D, sampleVehicleRoutePose } from './physics';
import { createHueTree3D } from './proceduralModels';

export interface FirstPersonVehicleTransitProps {
  session: ActiveTransportSession;
  route: TravelRouteSpec;
  playerConfig?: CharacterConfigModel | null;
  onArrivedAtDropoff: (updatedSession: ActiveTransportSession) => void;
  onSkipLongRoad: (updatedSession: ActiveTransportSession) => void;
  onSwitchTo2DMap?: () => void;
}

/**
 * Locked authentic Hue route polyline in 3D meters (FPT School Huế → Cầu Phú Xuân → Cửa Ngăn → Ngọ Môn).
 * Every turn stays strictly on the road ribbon; zero clipping into water or flanking shophouses.
 */
export const HUE_FIRST_PERSON_ROUTE_WAYPOINTS: RoadWaypoint3D[] = [
  { x: 0, y: 0, z: 0, streetName: 'Cổng FPT School Huế — Đô thị An Vân Dương' },
  { x: 0, y: 0, z: -48, streetName: 'Đường Hoàng Quốc Việt' },
  { x: 14, y: 0, z: -98, streetName: 'Đường Võ Chí Công (QL49)' },
  { x: 18, y: 0, z: -152, streetName: 'Đại lộ Tố Hữu' },
  { x: 4, y: 0, z: -206, streetName: 'Vòng xoay Võ Nguyên Giáp — Tôn Đức Thắng' },
  { x: -12, y: 0, z: -258, streetName: 'Đường Lê Quý Đôn — Ngã Sáu Hùng Vương' },
  { x: -16, y: 0, z: -312, streetName: 'Đường Hà Nội — Hướng về Sông Hương' },
  { x: -16, y: 2.2, z: -362, streetName: 'Cầu Phú Xuân — Bắc qua Sông Hương', isBridge: true },
  { x: -16, y: 2.2, z: -430, streetName: 'Cầu Phú Xuân — Ngắm Sông Hương & Kỳ Đài', isBridge: true },
  { x: -16, y: 0, z: -478, streetName: 'Đường Lê Duẩn — Dọc bờ Bắc Kinh thành' },
  { x: 0, y: 0, z: -522, streetName: 'Tiến vào Cửa Ngăn (ĐT8B)', isGate: true },
  { x: 0, y: 0, z: -572, streetName: 'Đường 23 Tháng 8 — Hào nước Kinh thành' },
  { x: 0, y: 0, z: -618, streetName: 'Quảng trường Ngọ Môn — Điểm trả khách' },
];

const VEHICLE_LABELS: Record<TransportModeId, string> = {
  WALK: 'Đi bộ dọc phố Huế',
  SCHOOL_SHUTTLE: 'Xe đưa đón FPT School Huế (Khoang hành khách)',
  BUS: 'Xe buýt Huế (Ghế cạnh cửa sổ)',
  ELECTRIC_CAR: 'Xe điện di sản Huế (Góc nhìn mở)',
  TAXI: 'Taxi Huế (Ghế hành khách)',
  BICYCLE: 'Xe đạp học sinh (Góc nhìn người lái)',
  CYCLO: 'Xích lô cố đô (Góc nhìn mở phía trước)',
  DRAGON_BOAT: 'Thuyền rồng Sông Hương (Mũi thuyền)',
};

const SKIN_HEX_MAP: Record<string, number> = {
  skin_light: 0xf6d8c0,
  skin_warm: 0xedc09a,
  skin_tan: 0xd9a176,
  skin_deep: 0xb67b52,
};

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || ''),
    );
  } catch {
    return false;
  }
}

/**
 * Builds mode-specific camera-attached 3D cockpit / passenger window / bicycle handlebars rig.
 */
function createVehicleCameraRig(mode: TransportModeId, skinHex: number): THREE.Group {
  const rig = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x22292f, roughness: 0.42, metalness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });

  if (mode === 'BICYCLE') {
    // Student rider handlebars + stem + grips + player skin-toned hands
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 12), darkMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, -0.34, -0.58);
    rig.add(bar);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 10), darkMetal);
    stem.position.set(0, -0.45, -0.58);
    rig.add(stem);

    const basket = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.65, wireframe: true }),
    );
    basket.position.set(0, -0.42, -0.76);
    rig.add(basket);

    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
    handL.position.set(-0.24, -0.32, -0.56);
    const handR = handL.clone();
    handR.position.x = 0.24;
    rig.add(handL, handR);
    return rig;
  }

  if (mode === 'DRAGON_BOAT') {
    // Carved golden-crimson dragon prow extending forward over Perfume River
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a2b1d, roughness: 0.58 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b547, roughness: 0.3, metalness: 0.7 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.4), woodMat);
    deck.position.set(0, -0.55, -0.95);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 8), goldMat);
    prow.rotation.x = -Math.PI / 3;
    prow.position.set(0, -0.28, -1.55);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.7), woodMat);
    canopy.position.set(0, 0.52, -0.45);
    rig.add(deck, prow, canopy);
    return rig;
  }

  if (mode === 'CYCLO' || mode === 'ELECTRIC_CAR') {
    // Open sightseeing frame with warm side rails and overhead sun canopy
    const frameColor = mode === 'CYCLO' ? 0x1e5c4a : 0x2a6c8e;
    const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.45 });
    const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 8), frameMat);
    railL.position.set(-0.62, -0.05, -0.52);
    const railR = railL.clone();
    railR.position.x = 0.62;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.5), frameMat);
    roof.position.set(0, 0.46, -0.46);
    const footrest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.35), darkMetal);
    footrest.position.set(0, -0.5, -0.68);
    rig.add(railL, railR, roof, footrest);
    return rig;
  }

  // SCHOOL_SHUTTLE (FPT Orange/White cabin), PUBLIC_BUS, TAXI — Windshield + A-pillars + Dashboard
  const trimHex =
    mode === 'SCHOOL_SHUTTLE' ? 0xef6c21 : mode === 'TAXI' ? 0x2b7a4b : 0x22689a;
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.42 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x20272e, roughness: 0.68 });

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 0.42), dashMat);
  dash.position.set(0, -0.46, -0.68);
  const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.04, 0.06), trimMat);
  accentStrip.position.set(0, -0.35, -0.49);

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.09), trimMat);
  pillarL.position.set(-0.84, 0.06, -0.58);
  pillarL.rotation.z = -0.08;
  const pillarR = pillarL.clone();
  pillarR.position.x = 0.84;
  pillarR.rotation.z = 0.08;

  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.12), dashMat);
  headerBar.position.set(0, 0.56, -0.58);

  rig.add(dash, accentStrip, pillarL, pillarR, headerBar);
  return rig;
}

/**
 * First-Person 3D Vehicle Transit Simulator (V19.0)
 * Replaces 2D side-scroller transit with a live 3D passenger/rider road & Perfume River bridge journey.
 */
export function FirstPersonVehicleTransit({
  session,
  route,
  playerConfig = null,
  onArrivedAtDropoff,
  onSkipLongRoad,
  onSwitchTo2DMap,
}: FirstPersonVehicleTransitProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 4>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [progress01, setProgress01] = useState(session.transitProgress || 0);
  const [streetName, setStreetName] = useState(HUE_FIRST_PERSON_ROUTE_WAYPOINTS[0].streetName);

  const speedRef = useRef(speedMult);
  speedRef.current = speedMult;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const callbacksRef = useRef({ onArrivedAtDropoff, onSkipLongRoad });
  callbacksRef.current = { onArrivedAtDropoff, onSkipLongRoad };

  const skinHex = useMemo(
    () => SKIN_HEX_MAP[playerConfig?.skinToneId || 'skin_warm'] ?? 0xedc09a,
    [playerConfig?.skinToneId],
  );

  const completeArrival = useCallback(
    (skipped: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const arrivalSession: ActiveTransportSession = {
        ...session,
        phase: 'STEP_11_ARRIVE_DROPOFF',
        transitProgress: 1,
        canSkipLongRoad: false,
      };
      if (skipped) {
        callbacksRef.current.onSkipLongRoad(arrivalSession);
      } else {
        callbacksRef.current.onArrivedAtDropoff(arrivalSession);
      }
    },
    [session],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    finishedRef.current = false;

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    const isSoftwareGl = probeGl ? detectSoftwareWebGL(probeGl) : false;

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9fc9e4);
    scene.fog = new THREE.Fog(0xbad7ea, 35, 165);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const mats = createMaterialBank(renderer, isSoftwareGl);

    // Warm Hue daylight
    scene.add(new THREE.HemisphereLight(0xd9effc, 0x738564, 0.72));
    const sun = new THREE.DirectionalLight(0xfff1d2, 1.35);
    sun.position.set(28, 45, 22);
    scene.add(sun);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Extended meadow ground & Perfume River crossing around z = -396
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 820), mats.groundGrass);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.08, -320);
    worldGroup.add(ground);

    // Perfume River (Sông Hương) spanning cleanly under Cầu Phú Xuân (z = -352 .. -438)
    const river = new THREE.Mesh(new THREE.PlaneGeometry(360, 88), mats.waterSurface);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.05, -395);
    worldGroup.add(river);

    // Road ribbon segments + bridge deck + flanking trees/shophouses (strictly offset >= 8m from road!)
    const wps = HUE_FIRST_PERSON_ROUTE_WAYPOINTS;
    const isBoat = session.mode === 'DRAGON_BOAT';
    const shophouseColors = [0xf2e4c9, 0xead5b4, 0xf5ebd8, 0xe2d3bd];

    for (let i = 0; i < wps.length - 1; i++) {
      const a = wps[i];
      const b = wps[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      const midZ = (a.z + b.z) * 0.5;
      const angle = Math.atan2(dx, dz);

      if (!isBoat) {
        const roadMat = a.isBridge && b.isBridge ? mats.floorStoneCourtyard : mats.roadAsphalt;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, len + 2.5), roadMat);
        seg.position.set(midX, midY - 0.1, midZ);
        seg.rotation.y = angle;
        worldGroup.add(seg);

        // Bridge railings on Cầu Phú Xuân
        if (a.isBridge && b.isBridge) {
          for (const side of [-4.4, 4.4]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, len), mats.wallPlasterWarm);
            rail.position.set(midX + Math.cos(angle) * side, midY + 0.65, midZ - Math.sin(angle) * side);
            rail.rotation.y = angle;
            worldGroup.add(rail);
          }
        }
      }

      // Flanking trees & Hue buildings strictly outside the road/river corridor
      if (!(a.isBridge && b.isBridge)) {
        for (const side of [-1, 1]) {
          const offset = 10.5;
          const tx = midX + Math.cos(angle) * offset * side;
          const tz = midZ - Math.sin(angle) * offset * side;
          const tree = createHueTree3D(1.05, 0x3b7644);
          tree.position.set(tx, 0, tz);
          worldGroup.add(tree);

          if (i >= 1 && i <= 6) {
            const bx = midX + Math.cos(angle) * 16.5 * side;
            const bz = midZ - Math.sin(angle) * 16.5 * side;
            const h = 5.5 + ((i * 3) % 4);
            const house = new THREE.Mesh(
              new THREE.BoxGeometry(7.2, h, 10),
              new THREE.MeshStandardMaterial({ color: shophouseColors[(i + (side > 0 ? 1 : 0)) % shophouseColors.length], roughness: 0.85 }),
            );
            house.position.set(bx, h * 0.5, bz);
            worldGroup.add(house);
          }
        }
      }
    }

    // Iconic Cửa Ngăn archway at z = -522 (open 7.6m central passage so vehicle glides cleanly through!)
    const leftBastion = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 5), mats.wallChamBrick);
    leftBastion.position.set(-8.5, 3.5, -522);
    const rightBastion = new THREE.Mesh(new THREE.BoxGeometry(9, 7, 5), mats.wallChamBrick);
    rightBastion.position.set(8.5, 3.5, -522);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.4, 5), mats.wallChamBrick);
    archTop.position.set(0, 6.0, -522);
    const cuaNganPlaque = createSignPlaqueMesh('CỬA NGĂN · KINH THÀNH HUẾ', 'HƯỚNG QUẢNG TRƯỜNG NGỌ MÔN', 5.2, 0.8, '#6B241B', '#FFF8E7', '#E6B64B');
    cuaNganPlaque.position.set(0, 6.1, -519.4);
    worldGroup.add(leftBastion, rightBastion, archTop, cuaNganPlaque);

    // Destination Landmark Silhouette at z = -636 (Ngọ Môn Gate / Destination Banner)
    const ngoMonBase = new THREE.Mesh(new THREE.BoxGeometry(24, 5.2, 7), mats.wallChamBrick);
    ngoMonBase.position.set(0, 2.6, -636);
    const ngoMonPavilion = new THREE.Mesh(new THREE.BoxGeometry(15, 3.2, 5.2), mats.woodCrimsonColumn);
    ngoMonPavilion.position.set(0, 6.8, -636);
    const ngoMonRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 3.0, 4), mats.roofImperialGold);
    ngoMonRoof.rotation.y = Math.PI / 4;
    ngoMonRoof.position.set(0, 9.8, -636);
    const destPlaque = createSignPlaqueMesh(route.destinationName.toUpperCase(), 'ĐIỂM ĐẾN DI SẢN HUẾ', 7.2, 0.95, '#68211A', '#FFF8E8', '#F2C14E');
    destPlaque.position.set(0, 5.4, -632.3);
    worldGroup.add(ngoMonBase, ngoMonPavilion, ngoMonRoof, destPlaque);

    // First-person camera + vehicle cabin / handlebars rig
    const camera = new THREE.PerspectiveCamera(
      76,
      Math.max(0.5, (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720)),
      0.1,
      260,
    );
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    const vehicleRig = createVehicleCameraRig(session.mode, skinHex);
    camera.add(vehicleRig);

    const handleResize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Simulation state
    let prog = Math.min(0.95, Math.max(0, session.transitProgress || 0));
    const baseDurationSec = Math.max(16, Math.min(28, session.scaledDurationSec || 22));
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastNow = performance.now();
    let lastHudCommit = 0;
    let smoothYaw = 0;

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(next);
        return;
      }
      timerId = window.setTimeout(next, 85);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.008, (now - lastNow) / 1000));
      lastNow = now;

      if (!pausedRef.current && !finishedRef.current) {
        prog = Math.min(1, prog + (dt * speedRef.current) / baseDurationSec);
      }

      const pose = sampleVehicleRoutePose(wps, prog);
      // Smoothly interpolate camera yaw so corner turns feel cinematic
      const yawDiff = Math.atan2(Math.sin(pose.yaw - smoothYaw), Math.cos(pose.yaw - smoothYaw));
      smoothYaw += yawDiff * Math.min(1, dt * 4.5);

      const eyeY =
        session.mode === 'BICYCLE'
          ? 1.55
          : session.mode === 'DRAGON_BOAT'
            ? 1.15
            : session.mode === 'SCHOOL_SHUTTLE' || session.mode === 'BUS'
              ? 2.15
              : 1.48;
      const roadVibration = pausedRef.current ? 0 : Math.sin(now * 0.012) * 0.018;

      camera.position.set(
        isBoat ? -16 : pose.x,
        (isBoat ? 0.15 : pose.y) + eyeY + roadVibration,
        pose.z,
      );
      camera.rotation.y = smoothYaw;
      camera.rotation.x = -0.03;

      renderer.render(scene, camera);

      if (now - lastHudCommit >= 110 || prog >= 1) {
        lastHudCommit = now;
        setProgress01(prog);
        setStreetName(pose.streetName);
      }

      if (prog >= 1 && !finishedRef.current) {
        completeArrival(false);
        return;
      }

      afterDraw(tick);
    };

    // Draw initial frame synchronously
    const startPose = sampleVehicleRoutePose(wps, prog);
    camera.position.set(startPose.x, startPose.y + 1.85, startPose.z);
    camera.rotation.y = startPose.yaw;
    renderer.render(scene, camera);
    afterDraw(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      worldGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material && !Array.isArray(mesh.material)) mesh.material.dispose();
      });
      disposeMaterialBank(mats);
      envTarget.dispose();
      renderer.dispose();
    };
  }, [session.sessionId, session.mode, route.destinationName, skinHex, completeArrival]);

  const pct = Math.round(progress01 * 100);

  return (
    <div
      data-testid="hue-street-transit-scene"
      data-transit-engine="v19-first-person-3d"
      className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-[#142822] select-none"
    >
      {/* Dedicated WebGL container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* PERIMETER TRANSIT HUD (No backdrop-filter, clear windshield visibility) */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
        {/* Top Street Announcement & Destination Plate */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="pointer-events-auto rounded-2xl border border-[#E5BC61]/60 bg-[#112721]/92 px-4 py-2.5 text-[#FFF9EC] shadow-lg">
            <div className="flex items-center gap-2 text-xs font-bold text-[#F5C968]">
              <MapPin className="h-4 w-4" />
              <span>{VEHICLE_LABELS[session.mode]}</span>
            </div>
            <p data-testid="transit-street-name" className="mt-0.5 text-sm font-extrabold sm:text-base">
              {streetName}
            </p>
            <p className="text-[11px] text-[#C8DFD7]">
              Điểm đến: {route.destinationName} · {pct}% chặng đường
            </p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {onSwitchTo2DMap && (
              <button
                type="button"
                onClick={onSwitchTo2DMap}
                className="cursor-pointer rounded-xl border border-[#D8B464]/50 bg-[#122923]/92 px-3 py-2 text-xs font-bold text-[#EAF4F0] hover:bg-[#1B3D34]"
              >
                Bản đồ 2D
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8B464]/50 bg-[#122923]/92 px-3 py-2 text-xs font-bold text-[#FFF8EA] hover:bg-[#1B3D34]"
            >
              {isPaused ? <Play className="h-4 w-4 text-[#F3C55E]" /> : <Pause className="h-4 w-4 text-[#F3C55E]" />}
              <span>{isPaused ? 'Tiếp tục' : 'Tạm dừng'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8B464]/50 bg-[#122923]/92 px-3 py-2 text-xs font-bold text-[#F8D37A] hover:bg-[#1B3D34]"
            >
              <FastForward className="h-4 w-4" />
              <span>{speedMult}x</span>
            </button>
            <button
              type="button"
              data-testid="transit-skip-btn"
              onClick={() => completeArrival(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#E49521] px-4 py-2 text-xs font-extrabold text-[#11241E] shadow-md hover:bg-[#F2A735]"
            >
              <SkipForward className="h-4 w-4" />
              <span>Đến nơi ngay</span>
            </button>
          </div>
        </div>

        {/* Bottom Progress Strip */}
        <div className="mx-auto w-full max-w-2xl rounded-2xl border border-[#D8B464]/50 bg-[#112721]/90 px-4 py-3 text-[#FFF8EA] shadow-lg">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#D6EAE2]">
            <span>FPT School Huế</span>
            <span>Cầu Phú Xuân · Sông Hương</span>
            <span>{route.destinationName}</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#24473D]">
            <div
              className="h-full rounded-full bg-[#EEA42D] transition-all duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
