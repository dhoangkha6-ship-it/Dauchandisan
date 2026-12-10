import { ArrowLeft, BookOpen, ChevronRight, Compass, Loader2, Sparkles } from 'lucide-react';
import { DialogueBox } from '../../components/game/DialogueBox';
import { OverlayRoot } from '../../components/game/OverlayRoot';
import { resolveNpcProfile } from '../../world/NPCRegistry';
import {
  LIBRARY_DIALOGUE_SCRIPT,
  type LibraryDialogueChoice,
  type LibraryDialogueNodeId,
} from './LibrarySceneConfig';

export interface LibraryDialogueProps {
  open: boolean;
  nodeId: LibraryDialogueNodeId;
  reducedMotion: boolean;
  busy?: boolean;
  onSelectChoice: (choice: LibraryDialogueChoice) => void;
  onClose: () => void;
}

const PREVIOUS_NODE_MAP: Partial<Record<LibraryDialogueNodeId, LibraryDialogueNodeId>> = {
  passport_intro_02: 'welcome_01',
  assign_passport_03: 'passport_intro_02',
};

/**
 * V13.4 — Library Dialogue Orchestrator rendered strictly inside isolated OverlayRoot.
 * Uses authentic librarian bust portrait from NPCRegistry with zero world sprite overlap.
 */
export function LibraryDialogue({
  open,
  nodeId,
  reducedMotion,
  busy = false,
  onSelectChoice,
  onClose,
}: LibraryDialogueProps) {
  if (!open) return null;

  const node = LIBRARY_DIALOGUE_SCRIPT[nodeId];
  const prevNodeId = PREVIOUS_NODE_MAP[nodeId];
  const librarianProfile = resolveNpcProfile({ npcId: 'npc_librarian_fpt' });

  return (
    <OverlayRoot layer="dialogue" testId="library-dialogue-overlay-root">
      <div
        className="pointer-events-auto flex h-full w-full items-end justify-center bg-[#142620]/26 p-3 sm:p-5"
        onClick={(e) => {
          if (!busy && e.target === e.currentTarget) onClose();
        }}
      >
        <div
          data-testid="library-dialogue-container"
          data-node-id={nodeId}
          className="w-full max-w-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="space-y-2.5">
            <DialogueBox
              speakerName={node.speakerName}
              speakerRole={node.speakerRole}
              text={node.text}
              portraitSrc={librarianProfile.portraitAsset}
              portraitAlt="Cô Thủ thư FPT School Huế"
              stepIndex={typeof node.stepNumber === 'number' ? node.stepNumber - 1 : undefined}
              totalSteps={node.totalSteps}
              onClose={busy ? undefined : onClose}
              typewriter
              reducedMotion={reducedMotion}
              disabled={busy}
            />

        {/* Branching & Action Choices Bar — Guaranteed WCAG AA contrast on every step */}
        <div
          data-testid="library-dialogue-choices"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0] px-3.5 py-2.5 shadow-[0_10px_26px_rgba(32,19,6,0.28)]"
        >
          <div>
            {prevNodeId ? (
              <button
                type="button"
                data-testid="dialogue-back-step-btn"
                disabled={busy}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectChoice({
                    id: `back_to_${prevNodeId}`,
                    label: 'Quay lại',
                    variant: 'secondary',
                    nextNodeId: prevNodeId,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a96f] bg-[#f8ecd1] px-3.5 py-2 text-xs font-extrabold text-[#432e12] transition hover:bg-[#efddb5] disabled:opacity-60 sm:text-sm cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quay lại</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {node.choices.map((choice) => {
              const isGold = choice.variant === 'gold';
              const isPrimary = choice.variant === 'primary' || (!choice.variant && !isGold);
              const isPassportIssue = choice.action === 'ISSUE_PASSPORT';
              const isWorldMap = choice.action === 'CONTINUE_WORLD_MAP';
              const safeLabel =
                choice.label && choice.label.trim().length > 0
                  ? choice.label.trim()
                  : isPassportIssue
                    ? 'Nhận Hộ chiếu Di sản'
                    : 'Tiếp tục';

              return (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`dialogue-choice-${choice.id}`}
                  disabled={busy}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectChoice(choice);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition active:translate-y-0.5 disabled:opacity-60 sm:text-sm cursor-pointer ${
                    isGold
                      ? 'border-2 border-[#9a4706] bg-gradient-to-b from-[#ffbe33] to-[#e6750c] text-[#2b1403] shadow-[0_3px_0_#8a3e05] hover:brightness-105'
                      : isPrimary
                        ? 'border-2 border-[#123526] bg-[#1f4f3c] text-[#fff8e6] shadow-[0_3px_0_#0f2d22] hover:bg-[#2b6850]'
                        : 'border border-[#c9a96f] bg-[#f8ecd1] text-[#3d290f] hover:bg-[#efddb5]'
                  }`}
                >
                  {busy && isPassportIssue ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : isPassportIssue ? (
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  ) : isWorldMap ? (
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  ) : choice.action === 'OPEN_PASSPORT' ? (
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  <span>{busy && isPassportIssue ? 'Đang cấp hộ chiếu...' : safeLabel}</span>
                  {isPrimary && !isPassportIssue && !isWorldMap && choice.action !== 'OPEN_PASSPORT' ? (
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
            </div>
          </div>
        </div>
      </div>
    </div>
    </OverlayRoot>
  );
}
