import { useState } from 'react';
import { CurrencyDollarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type {
  PriceOverrideState,
  TeethDiagramHook
} from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { formatCurrency } from '@/utils/common/currency';

interface PriceOverrideDialogInnerProps {
  diagram: TeethDiagramHook;
  state: PriceOverrideState;
}

export function PriceOverrideDialogInner(props: PriceOverrideDialogInnerProps) {
  const { t } = useTranslation();

  const [price, setPrice] = useState(
    props.state.overriddenPrice !== null
      ? String(props.state.overriddenPrice)
      : String(props.state.originalPrice)
  );

  const parsedPrice = Number(price);
  const isValid = !Number.isNaN(parsedPrice) && parsedPrice >= 0;
  const hasOverride = isValid && parsedPrice !== props.state.originalPrice;

  const handleConfirm = () => {
    if (!isValid) return;
    props.diagram.setPriceOverride(
      props.state.treatmentId,
      hasOverride ? parsedPrice : null
    );
  };

  const handleReset = () => {
    setPrice(String(props.state.originalPrice));
  };

  return (
    <DialogWrapper
      open
      onOpenChange={(open) => {
        if (!open) props.diagram.closePriceOverrideDialog();
      }}
      title={t('teethDiagram.priceOverride.title')}
      description={t(
        'teethDiagram.priceOverride.description',
        'Override the price of "{{name}}" for this session only.',
        { name: props.state.treatmentName }
      )}
      icon={CurrencyDollarIcon}
      maxWidth="md:max-w-[380px]"
      confirmLabel={t('teethDiagram.priceOverride.save')}
      cancelLabel={t('common.cancel')}
      onConfirm={handleConfirm}
      confirmDisabled={!isValid}
    >
      <div className="space-y-3 py-2">
        <div className="flex items-center justify-between text-xs text-text-tertiary">
          <span>{t('teethDiagram.priceOverride.originalPrice')}</span>
          <span className="font-medium tabular-nums">
            {formatCurrency(props.state.originalPrice)}
          </span>
        </div>
        <div>
          <label className="text-xs font-medium text-text-secondary mb-1 block">
            {t('teethDiagram.priceOverride.sessionPrice')}
          </label>
          <Input
            type="number"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="tabular-nums"
            autoFocus
          />
        </div>
        {hasOverride && (
          <Button
            variant="link"
            size="link"
            onClick={handleReset}
            className="text-xs text-primary hover:text-primary/80"
          >
            {t('teethDiagram.priceOverride.reset')}
          </Button>
        )}
      </div>
    </DialogWrapper>
  );
}
