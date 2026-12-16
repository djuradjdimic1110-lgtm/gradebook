import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useGradeBook } from '../../context/GradeBookContext';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Обриши',
  loading = false,
}) => {
  const { t } = useGradeBook();
  return (
    <Modal open={open} onClose={onClose} title={t(title)} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3 mb-5">
        <div className="p-2 rounded-md bg-[var(--status-error)]/15 text-[var(--status-error)] shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{t(message)}</p>
      </div>
      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 rounded-md text-sm font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
        >
          {t('Откажи')}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="px-4 py-2 rounded-md text-sm font-medium bg-[var(--status-error)] hover:opacity-90 text-white transition-opacity cursor-pointer disabled:opacity-50"
        >
          {loading ? t('Брисање...') : t(confirmLabel)}
        </button>
      </div>
    </Modal>
  );
};
