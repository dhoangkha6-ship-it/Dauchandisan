import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { IconButton } from './IconButton';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
}

export interface ToastProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  info: 'border-[#c5d6e2] bg-[#f4f8fb] text-[#263947]',
  success: 'border-[#bfd8c9] bg-[#eef7f1] text-[#1d362c]',
  warning: 'border-[#e2cea3] bg-[#fcf6e8] text-[#7c5c26]',
  error: 'border-[#e4beb8] bg-[#fdf1ef] text-[#7a362c]',
};

export function Toast({ item, onDismiss }: ToastProps) {
  const variant = item.variant ?? 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 w-full max-w-sm rounded-lg border px-4 py-3 shadow-md ${VARIANT_CLASSES[variant]}`}
    >
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {variant === 'success' ? (
          <CheckCircle2 className="h-4 w-4" />
        ) : variant === 'error' || variant === 'warning' ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <Info className="h-4 w-4" />
        )}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{item.title}</p>
        {item.description ? (
          <p className="mt-0.5 text-xs opacity-90 leading-relaxed">{item.description}</p>
        ) : null}
      </div>
      <IconButton
        icon={<X className="h-3.5 w-3.5" />}
        label="Đóng thông báo"
        variant="subtle"
        size="sm"
        onClick={() => onDismiss(item.id)}
      />
    </div>
  );
}
