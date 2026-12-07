import type { ReactNode } from 'react';
import { ImageOff } from 'lucide-react';

export interface AssetPlaceholderProps {
  assetSlot: string;
  category: string;
  expectedPath?: string;
  aspectClass?: string;
  note?: string;
  children?: ReactNode;
}

export function AssetPlaceholder({
  assetSlot,
  category,
  expectedPath,
  aspectClass = 'min-h-[180px]',
  note,
  children,
}: AssetPlaceholderProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#c2b394] bg-parchment-light/70 p-6 text-center ${aspectClass}`}
    >
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg bg-parchment text-heritage-green">
        <ImageOff className="h-5 w-5" aria-hidden="true" />
      </div>
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-vermilion">
        ASSET REQUIRED
      </span>
      <p className="mt-1 text-sm font-semibold text-[#1f2924]">{assetSlot}</p>
      <p className="mt-0.5 text-xs text-[#44524b]">Phân loại: {category}</p>
      {expectedPath ? (
        <p className="mt-1 font-mono text-[11px] text-[#65736c]">{expectedPath}</p>
      ) : null}
      {note ? (
        <p className="mt-2 max-w-md text-xs text-[#44524b] leading-relaxed">{note}</p>
      ) : null}
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}
