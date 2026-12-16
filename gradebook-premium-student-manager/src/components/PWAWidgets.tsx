import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useGradeBook } from '../context/GradeBookContext';
import { Modal } from './modals/Modal';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useGradeBook();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
        {compact ? t('Инсталирај') : t('Инсталирај апликацију')}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-[var(--accent)]" />
          {t('Инсталирај')}
        </button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title={t('Инсталација на iPhone / iPad')}
          maxWidthClass="max-w-sm"
        >
          <ol className="space-y-2 text-sm text-[var(--text-secondary)] list-decimal pl-4">
            <li>
              {t('Додирните дугме')} <strong>Share</strong> {t('у траци Safari прегледача.')}
            </li>
            <li>
              {t('Изаберите опцију')} <strong>Add to Home Screen</strong>.
            </li>
            <li>
              {t('Потврдите додавање како бисте користили GradeBook као самосталну апликацију.')}
            </li>
          </ol>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useGradeBook();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-md border border-[var(--status-warning)]/40 bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--status-warning)] shadow-sm">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t('Режим ван мреже — користе се кеширани подаци')}</span>
    </div>
  );
};
