import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1f2924]/55 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`relative z-[80] w-full ${maxWidthClass} rounded-xl bg-[#fffdf8] border border-[#dcd2bc] shadow-lg overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#e5decb]">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#1f2924]">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-[#44524b]">{description}</p>
            ) : null}
          </div>
          <IconButton
            icon={<X className="h-4 w-4" />}
            label="Đóng cửa sổ"
            variant="subtle"
            size="sm"
            onClick={onClose}
          />
        </div>
        <div className="px-6 py-5 text-sm text-[#1f2924]">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 px-6 py-3.5 border-t border-[#e5decb] bg-parchment-light/60">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
