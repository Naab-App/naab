import { PriceOverrideDialogInner } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/price-override-dialog-inner';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface PriceOverrideDialogProps {
  diagram: TeethDiagramHook;
}

export function PriceOverrideDialog(props: PriceOverrideDialogProps) {
  const state = props.diagram.priceOverrideDialog;
  if (!state) return null;

  return <PriceOverrideDialogInner diagram={props.diagram} state={state} />;
}
