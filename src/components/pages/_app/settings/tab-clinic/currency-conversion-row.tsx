import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';

interface CurrencyConversionRowProps {
  currencyConversion: CurrencyConversionSettingsHook;
}

export function CurrencyConversionRow(props: CurrencyConversionRowProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-start md:items-center justify-between gap-3 py-3 md:py-4 border-b border-border-default last:border-b-0">
      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
        <span className="text-xs md:text-sm text-text-secondary">
          {t('settings.clinic.currencyConversion.label')}
        </span>
        <span className="text-sm md:text-base text-text-secondary w-fit">
          {t('settings.clinic.currencyConversion.description')}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
        <Button
          variant="outline"
          size="sm"
          className="h-9 md:h-10 px-3 md:px-6"
          onClick={props.currencyConversion.handleOpenDialog}
        >
          {t('settings.clinic.currencyConversion.action')}
        </Button>
      </div>
    </div>
  );
}
