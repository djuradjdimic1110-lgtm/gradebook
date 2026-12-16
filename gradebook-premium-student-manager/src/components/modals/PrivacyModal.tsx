import React from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useGradeBook } from '../../context/GradeBookContext';
import { Modal } from './Modal';

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ open, onClose }) => {
  const { t } = useGradeBook();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Политика приватности и заштита података')}
      subtitle={t('GradeBook · Ученички дневник')}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
        <div className="flex items-start gap-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-3">
          <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          <p className="text-xs text-[var(--text-primary)]">
            {t(
              'Ваши подаци о оценама, предметима, распореду и изостанцима припадају искључиво вама. Не продајемо и не делимо личне податке трећим лицима.'
            )}
          </p>
        </div>

        <section className="space-y-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            {t('1. Подаци који се чувају')}
          </h4>
          <p>
            {t(
              'Када се пријавите преко Google налога, чувамо име, имејл и профилну слику ради пријаве, као и предмете, оцене, обавезе, белешке, догађаје, распоред, изостанке и калкулацију поена у Google Cloud Firestore бази.'
            )}
          </p>
        </section>

        <section className="space-y-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            {t('2. Локални режим без налога')}
          </h4>
          <p>
            {t(
              'Ако изаберете „Пробај без налога“, сви подаци остају искључиво у локалној меморији вашег уређаја и не шаљу се на сервер док сами не повежете Google налог.'
            )}
          </p>
        </section>

        <section className="space-y-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            {t('3. Извоз и трајно брисање')}
          </h4>
          <p>
            {t(
              'У Подешавањима у сваком тренутку можете преузети све податке (JSON / CSV) или трајно обрисати свој налог и комплетну базу уноса једним кликом.'
            )}
          </p>
        </section>

        <section className="space-y-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            {t('4. Колачићи и оглашавање')}
          </h4>
          <p>
            {t(
              'Када је укључена аналитика или Google AdSense оглашавање, могу се користити колачићи ради статистике посећености и приказа огласа. Персонализоване огласе можете искључити у Google подешавањима огласа.'
            )}
          </p>
        </section>

        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <a
            href="/privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t('Отвори пуну страницу политике приватности')}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
          >
            {t('Затвори')}
          </button>
        </div>
      </div>
    </Modal>
  );
};
