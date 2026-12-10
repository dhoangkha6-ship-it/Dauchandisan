import { Bug, RotateCcw, X } from 'lucide-react';
import type {
  Direction8,
  NpcInteractionLifecycle,
  SceneDebugOverride,
  SceneScaleConfig,
  Vec2,
  WorldSceneDefinition,
} from '../types';
import {
  clearSceneDebugOverride,
  saveSceneDebugOverride,
} from '../SceneDebugManager';

function direction8ToUnit(dir: Direction8): Vec2 {
  const map: Record<Direction8, Vec2> = {
    N: { x: 0, y: -1 },
    NE: { x: 0.707, y: -0.707 },
    E: { x: 1, y: 0 },
    SE: { x: 0.707, y: 0.707 },
    S: { x: 0, y: 1 },
    SW: { x: -0.707, y: 0.707 },
    W: { x: -1, y: 0 },
    NW: { x: -0.707, y: -0.707 },
  };
  return map[dir];
}

function tracePoly(ctx: CanvasRenderingContext2D, poly: readonly Vec2[]): void {
  if (poly.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();
}

/**
 * Draws Admin-only World Scene Debug layers directly onto the 2D canvas (V11.3.1 §11):
 * - Green walkable polygons
 * - Red obstacle collision polygons
 * - Blue spawn points & interaction stand points
 * - Player feet anchor, collision circle, facing vector arrow, and live A* path polyline
 */
export function drawWorldSceneDebugOverlay(
  ctx: CanvasRenderingContext2D,
  scene: WorldSceneDefinition,
  playerPos: Vec2,
  playerFacing: Direction8,
  playerScale: number,
  interactionPhase: NpcInteractionLifecycle,
  pathQueue: readonly Vec2[],
): void {
  ctx.save();

  // 1. Walkable Polygons (Green)
  for (const wz of scene.walkableZones) {
    tracePoly(ctx, wz.polygon);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
  }

  // 2. Collision Polygons (Red)
  for (const cz of scene.collisionZones) {
    tracePoly(ctx, cz.polygon);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();
    if (cz.polygon[0]) {
      ctx.fillStyle = '#991B1B';
      ctx.font = '700 11px monospace';
      ctx.fillText(cz.id, cz.polygon[0].x + 6, cz.polygon[0].y + 15);
    }
  }

  // 3. Transition Zones (Amber dashed)
  for (const tz of scene.transitionZones) {
    tracePoly(ctx, tz.polygon);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Spawn Points (Purple diamonds)
  for (const sp of Object.values(scene.spawnPoints)) {
    ctx.fillStyle = '#7C3AED';
    ctx.beginPath();
    ctx.moveTo(sp.position.x, sp.position.y - 9);
    ctx.lineTo(sp.position.x + 9, sp.position.y);
    ctx.lineTo(sp.position.x, sp.position.y + 9);
    ctx.lineTo(sp.position.x - 9, sp.position.y);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 10px monospace';
    ctx.fillText(`SPAWN:${sp.id}`, sp.position.x + 12, sp.position.y + 3);
  }

  // 5. Interaction Stand Points (Blue circles + link to target)
  for (const item of scene.interactables) {
    const stand = item.standPoint ?? item.position;
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(stand.x, stand.y);
    ctx.lineTo(item.position.x, item.position.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
    ctx.beginPath();
    ctx.arc(stand.x, stand.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 6. Active A* Path Polyline (Cyan)
  if (pathQueue.length > 0) {
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(playerPos.x, playerPos.y);
    for (const wp of pathQueue) {
      ctx.lineTo(wp.x, wp.y);
    }
    ctx.stroke();
    ctx.fillStyle = '#0284C7';
    for (const wp of pathQueue) {
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 7. Player Foot Anchor, Collision Radius & Facing Vector Arrow
  ctx.strokeStyle = '#EA580C';
  ctx.fillStyle = 'rgba(234, 88, 12, 0.25)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(playerPos.x, playerPos.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const unit = direction8ToUnit(playerFacing);
  const arrowEndX = playerPos.x + unit.x * 46;
  const arrowEndY = playerPos.y + unit.y * 46;
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(playerPos.x, playerPos.y);
  ctx.lineTo(arrowEndX, arrowEndY);
  ctx.stroke();

  // Live telemetry tag at foot anchor
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(playerPos.x + 16, playerPos.y - 26, 210, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 11px monospace';
  ctx.fillText(
    `(${Math.round(playerPos.x)}, ${Math.round(playerPos.y)}) · ${playerFacing} · ${interactionPhase}`,
    playerPos.x + 22,
    playerPos.y - 10,
  );
  ctx.fillStyle = '#86EFAC';
  ctx.fillText(`scale=${playerScale.toFixed(2)}x`, playerPos.x + 22, playerPos.y + 6);

  ctx.restore();
}

export interface SceneDebugControlPanelProps {
  sceneId: string;
  sceneName: string;
  scaleConfig: Pick<SceneScaleConfig, 'baseCharacterScale' | 'farScale' | 'nearScale'>;
  override: SceneDebugOverride | null;
  enabled: boolean;
  onToggle: () => void;
  onChangeOverride: (next: SceneDebugOverride | null) => void;
}

/**
 * Floating Admin/Dev-Only Scene Alignment & Scale Calibrator Panel (V11.3.1 §11).
 * NEVER mounted for STUDENT accounts (caller checks canUseSceneDebug(role)).
 */
export function SceneDebugControlPanel({
  sceneId,
  sceneName,
  scaleConfig,
  override,
  enabled,
  onToggle,
  onChangeOverride,
}: SceneDebugControlPanelProps) {
  const baseVal = override?.baseCharacterScale ?? scaleConfig.baseCharacterScale;
  const farVal = override?.farScale ?? scaleConfig.farScale;
  const nearVal = override?.nearScale ?? scaleConfig.nearScale;

  const updateField = (patch: Partial<SceneDebugOverride>) => {
    const next: SceneDebugOverride = {
      ...(override ?? { sceneId }),
      sceneId,
      ...patch,
    };
    saveSceneDebugOverride(next);
    onChangeOverride(next);
  };

  return (
    <div
      data-testid="admin-scene-debug-control"
      className="fixed top-20 right-4 z-40 flex flex-col items-end gap-2"
    >
      <button
        type="button"
        data-testid="admin-scene-debug-toggle"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold shadow-lg cursor-pointer ${
          enabled
            ? 'border-[#16A34A] bg-[#0F172A] text-[#86EFAC]'
            : 'border-[#CBD5E1] bg-white/95 text-[#1E293B] hover:bg-[#F8FAFC]'
        }`}
      >
        <Bug className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{enabled ? 'Debug Scene: BẬT' : 'Debug Scene (Admin)'}</span>
      </button>

      {enabled && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-72 rounded-2xl border-2 border-[#334155] bg-[#0F172A]/96 p-3.5 text-xs text-[#F8FAFC] shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#334155] pb-2">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase text-[#86EFAC]">
                Scene Debug · {sceneId}
              </p>
              <p className="truncate font-bold text-white">{sceneName}</p>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label="Đóng bảng Debug"
              className="rounded-lg p-1 text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
            <span className="rounded bg-emerald-950 px-1.5 py-0.5 text-emerald-300">
              Xanh: Walkable
            </span>
            <span className="rounded bg-red-950 px-1.5 py-0.5 text-red-300">
              Đỏ: Obstacle
            </span>
            <span className="rounded bg-blue-950 px-1.5 py-0.5 text-blue-300">
              Lam: StandPoint
            </span>
          </div>

          <div className="space-y-2.5">
            <label className="block">
              <div className="mb-0.5 flex justify-between font-mono">
                <span>baseCharacterScale</span>
                <span className="text-[#86EFAC]">{baseVal.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.6}
                step={0.02}
                value={baseVal}
                onChange={(e) =>
                  updateField({ baseCharacterScale: Number(e.target.value) })
                }
                className="w-full accent-[#22C55E]"
              />
            </label>

            <label className="block">
              <div className="mb-0.5 flex justify-between font-mono">
                <span>farScale (xa camera)</span>
                <span className="text-[#93C5FD]">{farVal.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.55}
                max={1.25}
                step={0.02}
                value={farVal}
                onChange={(e) => updateField({ farScale: Number(e.target.value) })}
                className="w-full accent-[#38BDF8]"
              />
            </label>

            <label className="block">
              <div className="mb-0.5 flex justify-between font-mono">
                <span>nearScale (gần camera)</span>
                <span className="text-[#FDE047]">{nearVal.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.6}
                step={0.02}
                value={nearVal}
                onChange={(e) => updateField({ nearScale: Number(e.target.value) })}
                className="w-full accent-[#FACC15]"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              clearSceneDebugOverride(sceneId);
              onChangeOverride(null);
            }}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3 py-1.5 font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Khôi phục tỷ lệ mặc định</span>
          </button>
        </div>
      )}
    </div>
  );
}
