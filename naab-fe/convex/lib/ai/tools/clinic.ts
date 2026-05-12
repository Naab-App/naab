import { api } from "../../../_generated/api";
import { PERMISSIONS } from "../../rbac/constants";
import { asObject, asOptionalNumber, asOptionalString } from "./validate";
import type { AITool, AIToolOutcome } from "./types";

export const clinicOverview: AITool = {
  name: "clinicOverview",
  description:
    "Return a high-level overview of the active clinic: name, plan, branches, dentists count, today's visits, totals.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.CLINIC_READ],
  parameters: {
    type: "object",
    additionalProperties: false,
    properties: {},
  },
  parseArgs(_raw) {
    return {};
  },
  async handler(_parsed, toolCtx): Promise<AIToolOutcome> {
    const branchesRaw = await toolCtx.ctx.runQuery(api.branches.list, {});
    const dentistsRaw = await toolCtx.ctx.runQuery(api.dentists.list, {}).catch(() => null);
    const branches = (branchesRaw as unknown as unknown[]) ?? [];
    const dentists =
      ((dentistsRaw as unknown as { data?: unknown[] } | null)?.data ?? []) as unknown[];
    return {
      ok: true,
      result: {
        data: {
          branchCount: branches.length,
          branches,
          dentistCount: dentists.length,
        },
        summary: `Clinic has ${branches.length} branches and ${dentists.length} dentists`,
      },
    };
  },
};

export const listBranches: AITool = {
  name: "listBranches",
  description: "List all branches for the active clinic.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.BRANCHES_READ],
  parameters: { type: "object", additionalProperties: false, properties: {} },
  parseArgs(_raw) {
    return {};
  },
  async handler(_parsed, toolCtx): Promise<AIToolOutcome> {
    const branchesRaw = await toolCtx.ctx.runQuery(api.branches.list, {});
    const branches = (branchesRaw as unknown as unknown[]) ?? [];
    return {
      ok: true,
      result: {
        data: branches,
        summary: `${branches.length} branches`,
      },
    };
  },
};

export const listDentists: AITool = {
  name: "listDentists",
  description: "List all dentists registered in the active clinic.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.DENTISTS_READ],
  parameters: { type: "object", additionalProperties: false, properties: {} },
  parseArgs(_raw) {
    return {};
  },
  async handler(_parsed, toolCtx): Promise<AIToolOutcome> {
    const dentistsRaw = await toolCtx.ctx.runQuery(api.dentists.list, {});
    const dentists =
      ((dentistsRaw as unknown as { data?: unknown[] } | null)?.data ?? []) as unknown[];
    return {
      ok: true,
      result: {
        data: dentists,
        summary: `${dentists.length} dentists`,
      },
    };
  },
};

export const searchEverything: AITool = {
  name: "searchEverything",
  description:
    "Free-text search across patients in the active clinic when you need a quick lookup with a specific keyword. Pass a real `query` keyword (name, phone, etc.). For listing all patients without a keyword, use `searchPatients` with an empty query instead.",
  side: "read",
  requiredAnyPermission: [PERMISSIONS.PATIENTS_READ],
  parameters: {
    type: "object",
    required: ["query"],
    additionalProperties: false,
    properties: {
      query: { type: "string", minLength: 1 },
      limit: { type: "integer", minimum: 1, maximum: 10, default: 5 },
    },
  },
  parseArgs(raw) {
    const obj = asObject(raw);
    return {
      query: asOptionalString(obj.query, "query", { maxLength: 200 }) ?? "",
      limit:
        asOptionalNumber(obj.limit, "limit", {
          min: 1,
          max: 10,
          integer: true,
          clamp: true,
        }) ?? 5,
    };
  },
  async handler(parsed, toolCtx): Promise<AIToolOutcome> {
    const args = parsed as { query: string; limit: number };
    const search = args.query ? args.query : undefined;
    const patients = (await toolCtx.ctx
      .runQuery(api.patients.list, {
        search,
        limit: args.limit,
        page: 1,
      })
      .catch(() => ({ data: [] }))) as { data: unknown[] };
    const stock = (await toolCtx.ctx
      .runQuery(api.stockItems.listPage, {
        search: args.query,
        limit: args.limit,
        page: 1,
      } as never)
      .catch(() => ({ data: [] }))) as { data: unknown[] };
    return {
      ok: true,
      result: {
        data: {
          patients: patients.data,
          stockItems: stock.data,
        },
        summary: `Search '${args.query}' returned ${patients.data.length + stock.data.length} results`,
      },
    };
  },
};

export const CLINIC_TOOLS: readonly AITool[] = [
  clinicOverview,
  listBranches,
  listDentists,
  searchEverything,
];
