import { api } from "../../../_generated/api";
import { PERMISSIONS } from "../../rbac/constants";
import {
  asConvexId,
  asNumber,
  asObject,
  asOptionalNumber,
  asOptionalString,
} from "./validate";
import type { AITool, AIToolOutcome } from "./types";

export const searchStock: AITool = {
  name: "searchStock",
  description:
    "Search stock items in the active clinic by name. Returns id, name, sku, current totals.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.STOCK_READ],
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {
      query: { type: "string" },
      limit: { type: "integer", minimum: 1, maximum: 25, default: 10 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      query: asOptionalString(obj.query, "query", { maxLength: 200 }) ?? "",
      limit:
        asOptionalNumber(obj.limit, "limit", {
          min: 1,
          max: 25,
          integer: true,
          clamp: true,
        }) ?? 10,
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { query: string; limit: number };
    const result = (await toolCtx.ctx.runQuery(api.stockItems.listPage, {
      search: args.query || undefined,
      limit: args.limit,
      page: 1,
    } as never)) as { data: unknown[]; meta?: { totalCount?: number } };
    return {
      ok: true,
      result: {
        data: {
          totalMatched: result.meta?.totalCount ?? result.data.length,
          items: result.data,
        },
        summary: `Found ${result.data.length} stock items`,
      },
    };
  },
};

export const restockItem: AITool = {
  name: "restockItem",
  description:
    "Adjust the quantity of a stock item at a branch (positive = add, negative = remove). Requires confirmation in the UI before execution.",
  side: "write",
  requiredAnyPermission: [PERMISSIONS.STOCK_REFILL, PERMISSIONS.STOCK_UPDATE],
  parameters: {
    type: "object",
    required: ["branchId", "stockItemId", "quantity"],
    additionalProperties: false,
    properties: {
      branchId: { type: "string" },
      stockItemId: { type: "string" },
      quantity: { type: "number" },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      branchId: asConvexId<"branches">(obj.branchId, "branchId"),
      stockItemId: asConvexId<"stockItems">(obj.stockItemId, "stockItemId"),
      quantity: asNumber(obj.quantity, "quantity"),
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as {
      branchId: string;
      stockItemId: string;
      quantity: number;
    };
    const result = await toolCtx.ctx.runMutation(api.stockItems.restock, {
      branchId: args.branchId,
      stockItemId: args.stockItemId as never,
      quantity: args.quantity,
    });
    return {
      ok: true,
      result: {
        data: result,
        summary: `Adjusted stock ${args.stockItemId} by ${args.quantity}`,
        entityType: "stockItem",
        entityId: args.stockItemId,
      },
    };
  },
};

export const INVENTORY_TOOLS: readonly AITool[] = [searchStock, restockItem];
