import { Loader2 } from 'lucide-react';

export interface LoadingScreenProps {
  message?: string;
  fullscreen?: boolean;
}

export function LoadingScreen({
  message = 'Đang tải không gian học tập...',
  fullscreen = false,
}: LoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex flex-col items-center justify-center gap-3 text-center px-6',
        fullscreen ? 'min-h-screen bg-[#f8f4ea]' : 'min-h-[240px] py-12',
      ].join(' ')}
    >
      <Loader2 className="h-7 w-7 animate-spin text-heritage-green" aria-hidden="true" />
      <p className="text-sm font-medium text-[#44524b]">{message}</p>
    </div>
  );
}
