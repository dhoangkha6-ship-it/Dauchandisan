import { useState } from 'react';
import { Box, Layers } from 'lucide-react';
import {
  MALE_CHARACTER_3D_CONFIG,
  type CameraPresetConfig,
} from '../../config/characterConfig';
import type { CharacterAnimationState, CharacterConfigModel } from '../../features/character/types/character.types';
import { mapAppAnimationTo3DState } from '../../systems/character';
import { CharacterViewer, type CharacterViewerStatus } from './CharacterViewer';

export interface CharacterCustomization3DProps {
  draft: CharacterConfigModel;
  animationState: CharacterAnimationState;
  onLocalGlbStatusChange?: (status: CharacterViewerStatus) => void;
}

/**
 * Modular 3D Character Customization & Inspection Panel (§11).
 * Connects the centralized CharacterConfigModel state to the real Three.js GLB CharacterViewer,
 * supporting 360° orbit, zoom, 6 reference viewpoints, and future rigged wardrobe/accessory slots.
 */
export function CharacterCustomization({
  draft,
  animationState,
  onLocalGlbStatusChange,
}: CharacterCustomization3DProps) {
  const [cameraPresetId, setCameraPresetId] = useState<CameraPresetConfig['id']>('front_0');
  const [presetNonce, setPresetNonce] = useState(0);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [viewerStatus, setViewerStatus] = useState<CharacterViewerStatus>('loading');

  const mappedState = mapAppAnimationTo3DState(animationState);

  return (
    <div
      data-testid="character-customization-3d"
      className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#d6c29f] bg-[#efe6d5]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dcc8a5] bg-[#f8f1dd] px-3 py-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#284E40]">
          <Box className="h-4 w-4 text-[#E5A237]" aria-hidden="true" />
          <span>{draft.displayName.trim() || MALE_CHARACTER_3D_CONFIG.displayName}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {MALE_CHARACTER_3D_CONFIG.camera.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setCameraPresetId(preset.id);
                setPresetNonce((n) => n + 1);
              }}
              className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                cameraPresetId === preset.id
                  ? 'bg-[#284E40] text-[#F8F1DD]'
                  : 'bg-white text-[#4f3d23] hover:bg-[#efe4cc]'
              }`}
            >
              {preset.angleDeg}°
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex-1">
        <CharacterViewer
          activeState={mappedState}
          cameraPresetId={cameraPresetId}
          cameraPresetNonce={presetNonce}
          localModelFile={localFile}
          onRequestLocalFile={setLocalFile}
          onStatusChange={(next) => {
            setViewerStatus(next);
            onLocalGlbStatusChange?.(next);
          }}
        />
      </div>

      <div className="flex items-center justify-between border-t border-[#dcc8a5] bg-[#f8f1dd] px-3 py-1.5 text-[11px] text-[#5c4a2e]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Layers className="h-3.5 w-3.5 text-[#284E40]" aria-hidden="true" />
          <span>
            Trạng thái 3D:{' '}
            <strong>
              {viewerStatus === 'ready'
                ? 'GLB 3D đang hiển thị'
                : viewerStatus === 'missing_glb'
                  ? 'Chưa có tệp GLB'
                  : viewerStatus === 'loading'
                    ? 'Đang kiểm tra...'
                    : 'Lỗi tải GLB'}
            </strong>
          </span>
        </span>
        <span className="font-mono text-[10px] text-[#714B32]">
          Slot trang phục: {draft.outfitId} · {draft.accessoryIds.length} phụ kiện
        </span>
      </div>
    </div>
  );
}
