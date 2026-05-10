export interface CanManageBranchStocksOptions {
  mode: 'create' | 'edit';
  isPermissionsReady: boolean;
  hasStockUpdatePermission: boolean;
  hasStockRefillPermission: boolean;
}

export interface CanUseStockRestockActionOptions {
  isPermissionsReady: boolean;
  hasStockUpdatePermission: boolean;
  hasStockRefillPermission: boolean;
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
