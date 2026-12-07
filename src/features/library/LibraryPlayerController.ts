import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  clampPointToLibraryWalkable,
  computeLibraryDepthZ,
  computeLibraryPerspectiveScale,
  evaluateLibraryDoorPortal,
  findLibraryWalkPath,
  isNearLibraryPoint,
  resolveLibraryMovementStep,
  type LibraryPoint2D,
} from './LibraryCollisionMap';
import {
  LIBRARY_LANDMARKS,
  LIBRARY_SECONDARY_OBJECTS,
  type LibrarySecondaryObjectConfig,
} from './LibrarySceneConfig';

export type PendingLibraryAction =
  | { type: 'talk_librarian' }
  | { type: 'inspect_object'; object: LibrarySecondaryObjectConfig }
  | { type: 'walk_school_door' }
  | null;

export interface UseLibraryPlayerControllerOptions {
  stageRef: RefObject<HTMLDivElement | null>;
  playerDomRef: RefObject<HTMLDivElement | null>;
  cameraTargetRef?: RefObject<HTMLDivElement | null>;
  initialPosition: LibraryPoint2D;
  movementLocked: boolean;
  reducedMotion?: boolean;
  onArriveLibrarian: () => void;
  onArriveSecondaryObject: (obj: LibrarySecondaryObjectConfig) => void;
  onEnterSchoolDoorPortal: () => void;
  onPositionPersist?: (pos: LibraryPoint2D) => void;
}

const WALK_SPEED_PCT_PER_SEC = 22.0;

/**
 * 2.5D Library Player Movement Controller (Sections 10, 12, 21 & 29).
 * - Smooth 60fps RAF loop with direct DOM mutation (zero per-frame React re-renders).
 * - Automatic A* pathfinding around Reading Table and Reception Desk on click/tap.
 * - WASD / Arrow keys + E / Enter natural proximity interaction.
 * - Physical doorway walk-through portal back to School with anti-loop hysteresis.
 * - Subtle smooth camera follow (panning gently on desktop & mobile so 16:9 never squishes).
 */
export function useLibraryPlayerController({
  stageRef,
  playerDomRef,
  cameraTargetRef,
  initialPosition,
  movementLocked,
  reducedMotion = false,
  onArriveLibrarian,
  onArriveSecondaryObject,
  onEnterSchoolDoorPortal,
  onPositionPersist,
}: UseLibraryPlayerControllerOptions) {
  const posRef = useRef<LibraryPoint2D>(clampPointToLibraryWalkable(initialPosition));
  const pathQueueRef = useRef<LibraryPoint2D[]>([]);
  const pendingActionRef = useRef<PendingLibraryAction>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const isMovingRef = useRef(false);
  const facingRef = useRef<'left' | 'right'>('right');
  const nearLibrarianRef = useRef(false);
  const nearObjectIdRef = useRef<LibrarySecondaryObjectConfig['id'] | null>(null);
  const nearDoorRef = useRef(false);
  // Anti-loop hysteresis: starts disarmed when arriving near Khu vực A so player must walk away or intentionally target door
  const doorPortalArmedRef = useRef(false);
  const doorTriggeredRef = useRef(false);
  const camOffsetRef = useRef({ x: 0, y: 0 });
  const lockedRef = useRef(movementLocked);
  lockedRef.current = movementLocked;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const callbacksRef = useRef({
    onArriveLibrarian,
    onArriveSecondaryObject,
    onEnterSchoolDoorPortal,
    onPositionPersist,
  });
  callbacksRef.current = {
    onArriveLibrarian,
    onArriveSecondaryObject,
    onEnterSchoolDoorPortal,
    onPositionPersist,
  };

  const [isMoving, setIsMoving] = useState(false);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isNearLibrarian, setIsNearLibrarian] = useState(false);
  const [nearObjectId, setNearObjectId] = useState<LibrarySecondaryObjectConfig['id'] | null>(null);
  const [isNearDoor, setIsNearDoor] = useState(false);
  const [clickTarget, setClickTarget] = useState<{ x: number; y: number; key: number } | null>(null);

  const syncCameraDom = useCallback(
    (pt: LibraryPoint2D, instant = false) => {
      const camEl = cameraTargetRef?.current;
      if (!camEl) return;
      if (reducedMotionRef.current) {
        camEl.style.transform = 'translate3d(0px, 0px, 0px)';
        return;
      }
      const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;
      // On narrow mobile screens, pan gently so player stays framed; on desktop keep very subtle depth parallax
      const maxShiftX = isNarrow ? 7.5 : 1.6;
      const maxShiftY = isNarrow ? 1.8 : 0.8;
      const desiredX = -((pt.x - 50) / 50) * maxShiftX;
      const desiredY = -((pt.y - 76) / 24) * maxShiftY;
      if (instant) {
        camOffsetRef.current = { x: desiredX, y: desiredY };
      } else {
        camOffsetRef.current.x += (desiredX - camOffsetRef.current.x) * 0.08;
        camOffsetRef.current.y += (desiredY - camOffsetRef.current.y) * 0.08;
      }
      camEl.style.transform = `translate3d(${camOffsetRef.current.x.toFixed(2)}%, ${camOffsetRef.current.y.toFixed(2)}%, 0)`;
    },
    [cameraTargetRef],
  );

  const syncPlayerDom = useCallback(
    (pt: LibraryPoint2D) => {
      const el = playerDomRef.current;
      if (!el) return;
      const scale = computeLibraryPerspectiveScale(pt.y);
      const zIndex = computeLibraryDepthZ(pt.y);
      el.style.left = `${pt.x}%`;
      el.style.top = `${pt.y}%`;
      el.style.zIndex = String(zIndex);
      el.style.transform = `translate(-50%, -94%) scale(${scale})`;
      el.dataset.depthZ = String(zIndex);
      el.dataset.posX = String(Number(pt.x.toFixed(1)));
      el.dataset.posY = String(Number(pt.y.toFixed(1)));
    },
    [playerDomRef],
  );

  const faceTowardX = useCallback((targetX: number) => {
    const nextFacing = targetX < posRef.current.x ? 'left' : 'right';
    if (facingRef.current !== nextFacing) {
      facingRef.current = nextFacing;
      setFacing(nextFacing);
    }
  }, []);

  const teleportTo = useCallback(
    (pt: LibraryPoint2D, armDoorPortal = false) => {
      const safe = clampPointToLibraryWalkable(pt);
      posRef.current = safe;
      pathQueueRef.current = [];
      pendingActionRef.current = null;
      doorPortalArmedRef.current = armDoorPortal;
      doorTriggeredRef.current = false;
      syncPlayerDom(safe);
      syncCameraDom(safe, true);
    },
    [syncCameraDom, syncPlayerDom],
  );

  const stopMovement = useCallback(() => {
    pathQueueRef.current = [];
    pendingActionRef.current = null;
    keysRef.current.clear();
    if (isMovingRef.current) {
      isMovingRef.current = false;
      setIsMoving(false);
    }
  }, []);

  const walkTo = useCallback(
    (destination: LibraryPoint2D, pendingAction: PendingLibraryAction = null) => {
      if (lockedRef.current) return;
      const clamped = clampPointToLibraryWalkable(destination);
      const waypoints = findLibraryWalkPath(posRef.current, clamped);
      pathQueueRef.current = waypoints;
      pendingActionRef.current = pendingAction;
      if (pendingAction?.type === 'walk_school_door') {
        doorPortalArmedRef.current = true;
      }
      setClickTarget({ x: clamped.x, y: clamped.y, key: Date.now() });
    },
    [],
  );

  const handleStagePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (lockedRef.current) return;
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const rawX = ((e.clientX - rect.left) / rect.width) * 100;
      const rawY = ((e.clientY - rect.top) / rect.height) * 100;
      walkTo({ x: rawX, y: rawY }, null);
    },
    [stageRef, walkTo],
  );

  // Keyboard listener (WASD + Arrows + E / Enter natural proximity interact)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (lockedRef.current) return;

      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        pathQueueRef.current = [];
        pendingActionRef.current = null;
        return;
      }

      if (key === 'e' || (key === 'enter' && target?.tagName !== 'BUTTON' && target?.tagName !== 'A')) {
        if (nearLibrarianRef.current) {
          e.preventDefault();
          stopMovement();
          faceTowardX(LIBRARY_LANDMARKS.librarianNpc.x);
          callbacksRef.current.onArriveLibrarian();
        } else if (nearObjectIdRef.current) {
          const obj = LIBRARY_SECONDARY_OBJECTS.find((o) => o.id === nearObjectIdRef.current);
          if (obj) {
            e.preventDefault();
            stopMovement();
            faceTowardX(obj.anchor.x);
            callbacksRef.current.onArriveSecondaryObject(obj);
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [faceTowardX, stopMovement]);

  // Main 60fps RAF Movement, Pathfinding, Depth Sorting & Portal Loop
  useEffect(() => {
    syncPlayerDom(posRef.current);
    syncCameraDom(posRef.current, true);

    let rafId = 0;
    let lastTime = performance.now();
    let lastPersistTime = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!lockedRef.current && !document.hidden) {
        let moveDx = 0;
        let moveDy = 0;
        let movedThisFrame = false;

        // 1. Keyboard directional vector
        const keys = keysRef.current;
        let kbX = 0;
        let kbY = 0;
        if (keys.has('a') || keys.has('arrowleft')) kbX -= 1;
        if (keys.has('d') || keys.has('arrowright')) kbX += 1;
        if (keys.has('w') || keys.has('arrowup')) kbY -= 1;
        if (keys.has('s') || keys.has('arrowdown')) kbY += 1;

        if (kbX !== 0 || kbY !== 0) {
          const len = Math.hypot(kbX, kbY);
          const step = WALK_SPEED_PCT_PER_SEC * dt;
          moveDx = (kbX / len) * step;
          moveDy = (kbY / len) * step * 0.72;
          const res = resolveLibraryMovementStep(posRef.current, moveDx, moveDy);
          posRef.current = res.next;
          movedThisFrame = res.moved;
        } else if (pathQueueRef.current.length > 0) {
          const currentTarget = pathQueueRef.current[0];
          const dx = currentTarget.x - posRef.current.x;
          const dy = currentTarget.y - posRef.current.y;
          const dist = Math.hypot(dx, dy);
          const step = WALK_SPEED_PCT_PER_SEC * dt;

          if (dist <= Math.max(0.75, step)) {
            const res = resolveLibraryMovementStep(posRef.current, dx, dy);
            posRef.current = res.next;
            pathQueueRef.current.shift();

            if (pathQueueRef.current.length === 0) {
              movedThisFrame = false;
              const action = pendingActionRef.current;
              pendingActionRef.current = null;
              if (action?.type === 'talk_librarian') {
                faceTowardX(LIBRARY_LANDMARKS.librarianNpc.x);
                callbacksRef.current.onArriveLibrarian();
              } else if (action?.type === 'inspect_object') {
                faceTowardX(action.object.anchor.x);
                callbacksRef.current.onArriveSecondaryObject(action.object);
              } else if (action?.type === 'walk_school_door' && !doorTriggeredRef.current) {
                doorTriggeredRef.current = true;
                callbacksRef.current.onEnterSchoolDoorPortal();
              }
            } else {
              movedThisFrame = true;
            }
          } else {
            moveDx = (dx / dist) * step;
            moveDy = (dy / dist) * step;
            const res = resolveLibraryMovementStep(posRef.current, moveDx, moveDy);
            if (!res.moved) {
              pathQueueRef.current = [];
              const action = pendingActionRef.current;
              pendingActionRef.current = null;
              if (
                action?.type === 'talk_librarian' &&
                isNearLibraryPoint(
                  posRef.current,
                  LIBRARY_LANDMARKS.librarianInteractPoint,
                  LIBRARY_LANDMARKS.librarianInteractRadius + 4,
                )
              ) {
                faceTowardX(LIBRARY_LANDMARKS.librarianNpc.x);
                callbacksRef.current.onArriveLibrarian();
              } else if (action?.type === 'inspect_object') {
                faceTowardX(action.object.anchor.x);
                callbacksRef.current.onArriveSecondaryObject(action.object);
              }
            } else {
              posRef.current = res.next;
              movedThisFrame = true;
            }
          }
        }

        if (movedThisFrame) {
          syncPlayerDom(posRef.current);
          if (Math.abs(moveDx) > 0.03) {
            const nextFacing = moveDx < 0 ? 'left' : 'right';
            if (facingRef.current !== nextFacing) {
              facingRef.current = nextFacing;
              setFacing(nextFacing);
            }
          }
        }
        syncCameraDom(posRef.current, false);

        if (movedThisFrame !== isMovingRef.current) {
          isMovingRef.current = movedThisFrame;
          setIsMoving(movedThisFrame);
          if (!movedThisFrame && callbacksRef.current.onPositionPersist && now - lastPersistTime > 2200) {
            lastPersistTime = now;
            callbacksRef.current.onPositionPersist(posRef.current);
          }
        }

        // Physical Door Portal Walk-Through Check (Khu vực A, Section 21) with anti-loop hysteresis
        if (!doorTriggeredRef.current) {
          const portalEval = evaluateLibraryDoorPortal(posRef.current, doorPortalArmedRef.current);
          doorPortalArmedRef.current = portalEval.nextArmed;
          if (portalEval.triggered) {
            doorTriggeredRef.current = true;
            pathQueueRef.current = [];
            keysRef.current.clear();
            isMovingRef.current = false;
            setIsMoving(false);
            callbacksRef.current.onEnterSchoolDoorPortal();
          }
        }

        const nextNearDoor = isNearLibraryPoint(posRef.current, LIBRARY_LANDMARKS.schoolDoorPortal, 9);
        if (nextNearDoor !== nearDoorRef.current) {
          nearDoorRef.current = nextNearDoor;
          setIsNearDoor(nextNearDoor);
        }

        // Proximity flags (updated only on threshold crossing)
        const nextNearLib = isNearLibraryPoint(
          posRef.current,
          LIBRARY_LANDMARKS.librarianInteractPoint,
          LIBRARY_LANDMARKS.librarianInteractRadius,
        );
        if (nextNearLib !== nearLibrarianRef.current) {
          nearLibrarianRef.current = nextNearLib;
          setIsNearLibrarian(nextNearLib);
        }

        let foundObjId: LibrarySecondaryObjectConfig['id'] | null = null;
        for (const obj of LIBRARY_SECONDARY_OBJECTS) {
          if (isNearLibraryPoint(posRef.current, obj.interactPoint, obj.interactRadius)) {
            foundObjId = obj.id;
            break;
          }
        }
        if (foundObjId !== nearObjectIdRef.current) {
          nearObjectIdRef.current = foundObjId;
          setNearObjectId(foundObjId);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [faceTowardX, syncCameraDom, syncPlayerDom]);

  return {
    posRef,
    isMoving,
    facing,
    isNearLibrarian,
    nearObjectId,
    isNearDoor,
    clickTarget,
    walkTo,
    teleportTo,
    stopMovement,
    faceTowardX,
    handleStagePointerDown,
  };
}
