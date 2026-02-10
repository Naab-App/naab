import { useState } from 'react';

import { CurrencyDollarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { PriceOverrideState } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface PriceOverrideDialogProps {
  state: PriceOverrideState;
  onSave: (treatmentId: string, price: number | null) => void;
  onClose: () => void;
}

export function PriceOverrideDialog(props: PriceOverrideDialogProps) {
  const { state, onSave, onClose } = props;
  const { t } = useTranslation();

  const [price, setPrice] = useState(
    state.overriddenPrice !== null
      ? String(state.overriddenPrice)
      : String(state.originalPrice)
  );

  const parsedPrice = Number(price);
  const isValid = !Number.isNaN(parsedPrice) && parsedPrice >= 0;
  const hasOverride = isValid && parsedPrice !== state.originalPrice;

  const handleConfirm = () => {
    if (!isValid) return;
    onSave(state.treatmentId, hasOverride ? parsedPrice : null);
  };

  const handleReset = () => {
    setPrice(String(state.originalPrice));
  };

  return (
    <DialogWrapper
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('teethDiagram.priceOverride.title', 'Set Session Price')}
      description={t(
        'teethDiagram.priceOverride.description',
        'Override the price of "{{name}}" for this session only.',
        { name: state.treatmentName }
      )}
      icon={CurrencyDollarIcon}
      maxWidth="md:max-w-[380px]"
      confirmLabel={t('teethDiagram.priceOverride.save', 'Save')}
      cancelLabel={t('common.cancel', 'Cancel')}
      onConfirm={handleConfirm}
      confirmDisabled={!isValid}
    >
      <div className="space-y-3 py-2">
        <div className="flex items-center justify-between text-xs text-text-tertiary">
          <span>
            {t('teethDiagram.priceOverride.originalPrice', 'Original price')}
          </span>
          <span className="font-medium tabular-nums">
            {state.originalPrice.toLocaleString()}
          </span>
        </div>

        <div>
          <label className="text-xs font-medium text-text-secondary mb-1 block">
            {t('teethDiagram.priceOverride.sessionPrice', 'Session price')}
          </label>
          <Input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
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
            {t('teethDiagram.priceOverride.reset', 'Reset to original price')}
          </Button>
        )}
      </div>
    </DialogWrapper>
  );
}
