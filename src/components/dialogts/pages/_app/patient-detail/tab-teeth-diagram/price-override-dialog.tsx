import { useEffect, useState } from 'react';
import { CurrencyDollarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

const MAX_PRICE = 99999;

interface PriceOverrideDialogProps {
  diagram: TeethDiagramHook;
}

export function PriceOverrideDialog(props: PriceOverrideDialogProps) {
  const state = props.diagram.priceOverrideDialog;
  const [lastState, setLastState] = useState(state);

  useEffect(() => {
    if (state) {
      setLastState(state);
    }
  }, [state]);

  const isOpen = state !== null;
  const displayState = state ?? lastState;

  if (!displayState) return null;

  return (
    <PriceOverrideDialogContent
      diagram={props.diagram}
      state={displayState}
      open={isOpen}
    />
  );
}

interface PriceOverrideDialogContentProps {
  diagram: TeethDiagramHook;
  state: NonNullable<TeethDiagramHook['priceOverrideDialog']>;
  open: boolean;
}

function getPriceOverrideValue(
  state: NonNullable<TeethDiagramHook['priceOverrideDialog']>
) {
  return state.overriddenPrice !== null
    ? String(state.overriddenPrice)
    : String(state.originalPrice);
}

function PriceOverrideDialogContent(props: PriceOverrideDialogContentProps) {
  const { t } = useTranslation();
  const shouldAutoFocus = canAutoFocus();

  const [price, setPrice] = useState(() => getPriceOverrideValue(props.state));

  useEffect(() => {
    setPrice(getPriceOverrideValue(props.state));
  }, [props.open, props.state]);

  const parsedPrice = Number(price);
  const isValid =
    !Number.isNaN(parsedPrice) && parsedPrice >= 0 && parsedPrice <= MAX_PRICE;
  const exceedsMax = !Number.isNaN(parsedPrice) && parsedPrice > MAX_PRICE;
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
      open={props.open}
      onOpenChange={(open) => {
        if (!open) props.diagram.closePriceOverrideDialog();
      }}
      title={props.state.treatmentName}
      icon={CurrencyDollarIcon}
      confirmLabel={t('common.saveChanges')}
      cancelLabel={t('common.cancel')}
      onConfirm={handleConfirm}
      confirmDisabled={!isValid}
      onEnterSubmit={handleConfirm}
      isEnterDisabled={() => !isValid}
    >
      <div className="flex flex-col gap-4 px-6">
        <label
          htmlFor="price-override-input"
          className="text-sm font-medium text-text-primary mb-1.5 block"
        >
          {t('teethDiagram.priceOverride.sessionPrice')}
        </label>
        <Input
          id="price-override-input"
          type="number"
          inputMode="decimal"
          name="sessionPrice"
          autoComplete="off"
          min={0}
          max={MAX_PRICE}
          ignoreEffectiveDir
          placeholder={t('teethDiagram.priceOverride.sessionPricePlaceholder')}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          className="tabular-nums"
          autoFocus={shouldAutoFocus}
          aria-invalid={exceedsMax}
        />
        {exceedsMax && (
          <p className="text-sm text-error mt-1.5">
            {t('common.validation.numberExceededMax')}
          </p>
        )}
        {hasOverride && (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={handleReset}
            className="mt-1.5 h-auto p-0 text-[13px] text-primary"
          >
            {t('teethDiagram.priceOverride.reset')}
          </Button>
        )}
      </div>
    </DialogWrapper>
  );
}
