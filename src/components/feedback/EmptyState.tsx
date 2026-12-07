import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  badgeText?: string;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  badgeText = 'CONTENT PENDING',
  action,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-[#c2b394] bg-parchment-light/50 p-8 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-parchment text-heritage-green">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7c5c26]">
        {badgeText}
      </p>
      <h3 className="mt-1.5 text-base font-semibold text-[#1f2924]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#44524b] leading-relaxed">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
