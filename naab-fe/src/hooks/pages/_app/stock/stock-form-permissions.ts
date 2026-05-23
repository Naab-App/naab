interface CanUseStockRestockActionOptions {
  isPermissionsReady: boolean;
  hasStockUpdatePermission: boolean;
  hasStockRefillPermission: boolean;
}

interface CanManageBranchStocksOptions extends CanUseStockRestockActionOptions {
  mode: 'create' | 'edit';
}

export function canUseStockRestockAction(
  options: CanUseStockRestockActionOptions
): boolean {
  return (
    options.isPermissionsReady &&
    (options.hasStockUpdatePermission || options.hasStockRefillPermission)
  );
}

export function canManageBranchStocks(
  options: CanManageBranchStocksOptions
): boolean {
  if (options.mode === 'create') {
    return true;
  }

  return canUseStockRestockAction(options);
}
