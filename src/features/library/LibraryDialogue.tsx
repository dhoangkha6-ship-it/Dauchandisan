import { BookOpen, Compass, Loader2, Sparkles } from 'lucide-react';
import { DialogueBox } from '../../components/game/DialogueBox';
import {
  LIBRARY_DIALOGUE_SCRIPT,
  LIBRARY_SCENE_METADATA,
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

/**
 * Library Dialogue Orchestrator wrapping the shared Phase 05 DialogueBox (Section 12, 26 & 29).
 * Driven strictly by LIBRARY_DIALOGUE_SCRIPT configuration — zero hard-coded prose in UI.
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

  return (
    <div
      data-testid="library-dialogue-container"
      data-node-id={nodeId}
      className="pointer-events-auto absolute inset-x-3 bottom-3 z-[105] mx-auto max-w-2xl sm:inset-x-6 sm:bottom-5"
    >
      <div className="space-y-2.5">
        <DialogueBox
          speakerName={node.speakerName}
          speakerRole={node.speakerRole}
          text={node.text}
          portraitSrc={LIBRARY_SCENE_METADATA.assets.librarianNpc}
          portraitAlt="Quản thủ thư viện"
          stepIndex={typeof node.stepNumber === 'number' ? node.stepNumber - 1 : undefined}
          totalSteps={node.totalSteps}
          onClose={busy ? undefined : onClose}
          typewriter
          reducedMotion={reducedMotion}
          disabled={busy}
        />

        {/* Branching & Action Choices Bar */}
        <div
          data-testid="library-dialogue-choices"
          className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border-2 border-[#c69d54] bg-[#fffaf0]/98 px-3.5 py-2.5 shadow-[0_10px_26px_rgba(32,19,6,0.28)]"
        >
          {node.choices.map((choice) => {
            const isGold = choice.variant === 'gold';
            const isPrimary = choice.variant === 'primary';
            const isPassportIssue = choice.action === 'ISSUE_PASSPORT';
            const isWorldMap = choice.action === 'CONTINUE_WORLD_MAP';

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
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition active:translate-y-0.5 disabled:opacity-60 sm:text-sm cursor-pointer ${
                  isGold
                    ? 'border-2 border-[#9a4706] bg-gradient-to-b from-[#ffbe33] to-[#e6750c] text-[#2b1403] shadow-[0_3px_0_#8a3e05] hover:brightness-105'
                    : isPrimary
                      ? 'border-2 border-[#153f2f] bg-heritage-green text-[#fff8e6] shadow-[0_3px_0_#0f2d22] hover:bg-heritage-green-light'
                      : 'border border-[#cfb17a] bg-[#faf0d9] text-[#4b3516] hover:bg-[#f2e2be]'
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
                <span>
                  {busy && isPassportIssue ? 'Đang cấp hộ chiếu...' : choice.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
