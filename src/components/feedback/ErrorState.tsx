import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

export interface ErrorStateProps {
  code?: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function ErrorState({ code, title, description, action }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-lg rounded-xl border border-[#e4beb8] bg-[#fffdf8] p-8 text-center shadow-xs"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#faeae8] text-vermilion">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      {code ? (
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-vermilion">
          MÃ LỖI {code}
        </p>
      ) : null}
      <h1 className="mt-2 font-serif text-2xl font-bold text-[#1f2924]">{title}</h1>
      <p className="mt-2.5 text-sm leading-relaxed text-[#44524b]">{description}</p>
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}
