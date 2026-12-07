import type { ReactNode } from 'react';

export interface InteractionPromptProps {
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  variant?: 'npc' | 'exit' | 'locked';
  onClick: () => void;
  testId?: string;
  className?: string;
}

/**
 * Reusable crisp world-space InteractionPrompt anchored over NPCs or scene exits.
 * Solid heritage surfaces (no backdrop-filter over live 2.5D scene).
 */
export function InteractionPrompt({
  label,
  sublabel,
  icon,
  variant = 'npc',
  onClick,
  testId,
  className = '',
}: InteractionPromptProps) {
  const toneClasses =
    variant === 'exit'
      ? 'border-[#9a4706] bg-gradient-to-b from-[#ffca4d] to-[#f28715] text-[#2c1402] shadow-[0_4px_0_#8a3e05,0_8px_18px_rgba(32,18,4,0.3)]'
      : variant === 'locked'
        ? 'border-[#b9873b] bg-[#fff8e8] text-[#6d4e1f] shadow-[0_6px_14px_rgba(32,18,4,0.22)]'
        : 'border-[#16422c] bg-heritage-green text-[#fff8e7] shadow-[0_4px_0_#0f3020,0_8px_18px_rgba(14,35,24,0.32)]';

  return (
    <button
      type="button"
      data-testid={testId}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`group inline-flex flex-col items-center rounded-xl border-2 px-3 py-1.5 text-center transition hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${toneClasses} ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-extrabold tracking-tight">
        {icon}
        <span>{label}</span>
      </span>
      {sublabel ? (
        <span className="mt-0.5 whitespace-nowrap text-[10px] font-semibold opacity-90">
          {sublabel}
        </span>
      ) : null}
    </button>
  );
}
