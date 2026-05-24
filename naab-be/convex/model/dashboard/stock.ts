import type { Id } from "../../_generated/dataModel";
import type { ActiveClinicQueryCtx } from "../../functions";
import { PERMISSIONS } from "../../lib/rbac/constants";
import { hasPermissionValue } from "@naab/shared/rbac";
import { getBranchPublicId, requireBranchByExternalId } from "../branches";

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

const EMPTY_STOCK_OVERVIEW = {
  counts: { total: 0, available: 0, lowStock: 0, outOfStock: 0 },
  criticalItems: [] as StockCriticalItem[],
  branches: [] as {
    id: string;
    name: string;
    code: string;
    address: string | null;
  }[],
};

type StockCriticalItem = {
  stockItemId: Id<"stockItems">;
  stockItemName: string;
  branchId: string;
  branchName: string;
  quantity: number;
  assetValue: string;
  status: "low_stock" | "out_of_stock";
};

export async function getStockOverviewForClinic(
  ctx: Pick<ActiveClinicQueryCtx, "clinicId" | "permissions" | "db">,
  args?: { branchId?: string },
) {
  if (!hasPermissionValue(ctx.permissions, PERMISSIONS.DASHBOARD_READ)) {
    return EMPTY_STOCK_OVERVIEW;
  }

  const branchFilter = args?.branchId
    ? await requireBranchByExternalId(ctx, ctx.clinicId, args.branchId)
    : null;
  const [stockItems, branches, branchStockRows] = await Promise.all([
    ctx.db
      .query("stockItems")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect(),
    ctx.db
      .query("branches")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect(),
    ctx.db
      .query("branchStock")
      .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
      .collect(),
  ]);

  const activeBranches = branches.filter((b) => b.deletedAt === undefined);
  const scopedBranches = branchFilter ? [branchFilter] : activeBranches;
  const activeStockItems = stockItems.filter((item) => item.deletedAt === undefined);
  const branchSummaries = activeBranches.map((branch) => ({
    id: getBranchPublicId(branch),
    name: branch.name,
    code: branch.code,
    address: branch.address ?? null,
  }));

  const stockByItemAndBranch = new Map(
    branchStockRows.map((row) => [
      `${row.stockItemId}:${row.branchId}`,
      row.physicalQuantity,
    ]),
  );

  let total = 0;
  let available = 0;
  let lowStock = 0;
  let outOfStock = 0;
  const criticalItems: StockCriticalItem[] = [];

  for (const item of activeStockItems) {
    const threshold = item.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
    const assetValue = String(item.assetValue ?? 0);

    for (const branch of scopedBranches) {
      const quantity =
        stockByItemAndBranch.get(`${item._id}:${branch._id}`) ?? 0;
      total += 1;

      const status =
        quantity <= 0
          ? "out_of_stock"
          : quantity <= threshold
            ? "low_stock"
            : null;
      if (status === null) {
        available += 1;
        continue;
      }
      if (status === "out_of_stock") outOfStock += 1;
      else lowStock += 1;
      criticalItems.push({
        stockItemId: item._id,
        stockItemName: item.name,
        branchId: getBranchPublicId(branch),
        branchName: branch.name,
        quantity,
        assetValue,
        status,
      });
    }
  }

  criticalItems.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "out_of_stock" ? -1 : 1;
    }
    return a.quantity - b.quantity || a.stockItemName.localeCompare(b.stockItemName);
  });

  return {
    counts: { total, available, lowStock, outOfStock },
    criticalItems,
    branches: branchSummaries,
  };
}
