export interface LowStockBranchItem {
  stockItemId: string;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: number;
}

export interface BranchLookup {
  id: string;
  name: string;
}
