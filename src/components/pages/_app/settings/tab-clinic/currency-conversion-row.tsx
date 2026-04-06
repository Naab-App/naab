import type { ReactElement } from 'react';
import { CoinsIcon, CurrencyDollarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import {
  SUPPORTED_CLINIC_CURRENCIES,
  type SupportedClinicCurrency
} from '@/constants/pages/_app/settings/currency-conversion';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';

interface CurrencyConversionRowProps {
  currencyConversion: CurrencyConversionSettingsHook;
}

const CLINIC_CURRENCY_OPTION_ICONS = {
  ILS: (
    <CoinsIcon aria-hidden className="size-4 shrink-0" weight="regular" />
  ),
  USD: (
    <CurrencyDollarIcon
      aria-hidden
      className="size-4 shrink-0"
      weight="regular"
    />
  )
} satisfies Record<SupportedClinicCurrency, ReactElement>;

export function CurrencyConversionRow(props: CurrencyConversionRowProps) {
  const { t } = useTranslation();
  const description = props.currencyConversion.activeConversion
    ? t('settings.clinic.currencyConversion.lockedDescription')
    : props.currencyConversion.isOwner
      ? t('settings.clinic.currencyConversion.description')
      : t('settings.clinic.currencyConversion.ownerOnlyDescription');
  const options = SUPPORTED_CLINIC_CURRENCIES.map((currency) => ({
    value: currency,
    label: t(`settings.clinic.currencyConversion.currencies.${currency}`),
    icon: CLINIC_CURRENCY_OPTION_ICONS[currency]
  }));

  return (
    <div className="border-b border-border-default py-1">
      <AppearanceSection
        title={t('settings.clinic.currencyConversion.label')}
        description={description}
      >
        <div className="w-fit min-w-28 shrink-0 lg:min-w-36">
          <AppearanceOptionPicker
            value={props.currencyConversion.currentCurrency}
            onValueChange={props.currencyConversion.handleCurrencyChange}
            options={options}
            disabled={!props.currencyConversion.canEdit}
            animatedTabs={false}
          />
        </div>
      </AppearanceSection>
    </div>
  );
}
