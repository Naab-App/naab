const UPGRADE_PRICING_DIALOG_OPEN_EVENT = 'naab:upgrade-pricing-dialog:open';

type UpgradePricingDialogOpenHandler = () => void;

export function requestOpenUpgradePricingDialog() {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new CustomEvent(UPGRADE_PRICING_DIALOG_OPEN_EVENT));
}

export function subscribeToUpgradePricingDialogOpen(
  handler: UpgradePricingDialogOpenHandler
) {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  window.addEventListener(UPGRADE_PRICING_DIALOG_OPEN_EVENT, handler);

  return () => {
    window.removeEventListener(UPGRADE_PRICING_DIALOG_OPEN_EVENT, handler);
  };
}
