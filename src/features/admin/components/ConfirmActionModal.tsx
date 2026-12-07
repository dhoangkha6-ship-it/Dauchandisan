import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';

export interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  showReasonInput?: boolean;
  reasonPlaceholder?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (reason?: string) => void;
}

export function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel,
  tone = 'primary',
  showReasonInput = false,
  reasonPlaceholder = 'Nhập ghi chú kiểm toán (không bắt buộc)...',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmActionModalProps) {
  const [reason, setReason] = useState('');

  const handleClose = () => {
    if (loading) return;
    setReason('');
    onCancel();
  };

  const handleConfirm = () => {
    onConfirm(reason.trim() || undefined);
    setReason('');
  };

  return (
    <Modal open={open} onClose={handleClose} title={title}>
      <div className="space-y-4">
        <div
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed ${
            tone === 'danger'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-[#e3d2a8] bg-[#fcf7ea] text-[#5c4215]'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{description}</span>
        </div>

        {showReasonInput && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2d3b34]">
              Ghi chú lưu nhật ký kiểm toán
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="w-full rounded-xl border border-[#d6ccb6] bg-white px-3 py-2 text-xs text-[#1f2924] outline-none focus:border-heritage-green"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            className="rounded-xl border border-[#d6ccb6] bg-white px-4 py-2 text-xs font-semibold text-[#47554e] hover:bg-[#f6f1e6] cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirm}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition cursor-pointer disabled:opacity-60 ${
              tone === 'danger'
                ? 'bg-[#b3382b] hover:bg-[#952c21]'
                : 'bg-heritage-green hover:bg-heritage-green-light'
            }`}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
