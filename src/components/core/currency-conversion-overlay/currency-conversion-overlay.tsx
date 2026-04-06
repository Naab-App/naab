import { ArrowsLeftRightIcon, CurrencyDollarIcon } from '@phosphor-icons/react';
import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { BlockingOverlayCard } from '@/components/core/connection-check-overlay/blocking-overlay-card';
import { BlockingOverlayShell } from '@/components/core/connection-check-overlay/blocking-overlay-shell';
import { CLINIC_CURRENCY_CONVERSION_PREVIEW_BASE_AMOUNT, calculateConvertedAmount } from '@/constants/pages/_app/settings/currency-conversion';
import { useConnectionStore } from '@/stores/connection';
import { useCurrencyStore } from '@/stores/currency';

const OVERLAY_SHOW_AFTER_MS = 2000;

interface CurrencyConversionOverlayContentProps {
  titleId: string;
  descriptionId: string;
}

function CurrencyConversionOverlayContent(
  props: CurrencyConversionOverlayContentProps
) {
  const { t } = useTranslation();
  const activeConversion = useCurrencyStore((state) => state.activeConversion);

  if (!activeConversion) {
    return null;
  }

  const previewAmount = calculateConvertedAmount(
    CLINIC_CURRENCY_CONVERSION_PREVIEW_BASE_AMOUNT,
    activeConversion.rate
  ).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const titleKey =
    activeConversion.status === 'completed'
      ? 'settings.clinic.currencyConversion.overlay.completedTitle'
      : 'settings.clinic.currencyConversion.overlay.pendingTitle';
  const descriptionKey =
    activeConversion.status === 'completed'
      ? 'settings.clinic.currencyConversion.overlay.completedDescription'
      : 'settings.clinic.currencyConversion.overlay.pendingDescription';
  const sourceCurrencyLabel = t(
    `settings.clinic.currencyConversion.currencies.${activeConversion.sourceCurrency}`
  );
  const targetCurrencyLabel = t(
    `settings.clinic.currencyConversion.currencies.${activeConversion.targetCurrency}`
  );

  return (
    <BlockingOverlayCard className="max-w-lg">
      <div className="flex flex-col items-center px-8 py-10 text-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-full border border-border-default bg-background-surface text-text-primary">
          <CurrencyDollarIcon size={28} weight="duotone" />
        </div>
        <h2
          id={props.titleId}
          className="text-xl font-semibold text-text-primary"
        >
          {t(titleKey)}
        </h2>
        <p
          id={props.descriptionId}
          className="mt-3 max-w-md text-sm leading-relaxed text-text-secondary"
        >
          {t(descriptionKey)}
        </p>
        <div className="mt-8 grid w-full gap-3 text-start">
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border-default bg-background-surface px-4 py-3">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wide text-text-tertiary">
                {t('settings.clinic.currencyConversion.overlay.fromLabel')}
              </div>
              <div className="mt-1 text-sm font-medium text-text-primary">
                {sourceCurrencyLabel}
              </div>
            </div>
            <div className="flex items-center justify-center text-text-tertiary">
              <ArrowsLeftRightIcon size={18} weight="duotone" />
            </div>
            <div className="min-w-0 text-end">
              <div className="text-[11px] uppercase tracking-wide text-text-tertiary">
                {t('settings.clinic.currencyConversion.overlay.toLabel')}
              </div>
              <div className="mt-1 text-sm font-medium text-text-primary">
                {targetCurrencyLabel}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border-default bg-background-surface px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-text-tertiary">
              {t('settings.clinic.currencyConversion.overlay.rateLabel')}
            </div>
            <div className="mt-1 text-sm font-medium text-text-primary">
              {activeConversion.rate}
            </div>
          </div>
          <div className="rounded-2xl border border-border-default bg-background-surface px-4 py-3 text-sm text-text-secondary">
            {t('settings.clinic.currencyConversion.overlay.previewExample', {
              sourceAmount: CLINIC_CURRENCY_CONVERSION_PREVIEW_BASE_AMOUNT,
              sourceCurrency: sourceCurrencyLabel,
              targetAmount: previewAmount,
              targetCurrency: targetCurrencyLabel,
            })}
          </div>
        </div>
      </div>
    </BlockingOverlayCard>
  );
}

export function CurrencyConversionOverlay() {
  const connectionIssue = useConnectionStore((state) => state.issue);
  const activeConversion = useCurrencyStore((state) => state.activeConversion);
  const conversionId = activeConversion?.conversionId ?? null;
  const [showAfterDelay, setShowAfterDelay] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const isVisible =
    connectionIssue === null &&
    activeConversion !== null &&
    showAfterDelay;

  useEffect(() => {
    if (conversionId === null) {
      setShowAfterDelay(false);
      return;
    }

    setShowAfterDelay(false);
    const timeoutIdByWindow = window.setTimeout(() => {
      setShowAfterDelay(true);
    }, OVERLAY_SHOW_AFTER_MS);

    return () => {
      window.clearTimeout(timeoutIdByWindow);
    };
  }, [conversionId]);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    const focusDialog = () => {
      dialogRef.current?.focus();
    };
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target;

      if (!(target instanceof Node) || dialogRef.current?.contains(target)) {
        return;
      }

      focusDialog();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        focusDialog();
      }
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    focusDialog();
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isVisible]);

  return (
    <AnimatePresence>
      {isVisible && (
        <BlockingOverlayShell showQuickActions={false}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            className="outline-none"
          >
            <CurrencyConversionOverlayContent
              titleId={titleId}
              descriptionId={descriptionId}
            />
          </div>
        </BlockingOverlayShell>
      )}
    </AnimatePresence>
  );
}
