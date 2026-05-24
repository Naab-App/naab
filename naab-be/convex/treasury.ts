import {
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  buildTreasurySummary,
  treasurySummaryArgs,
} from "./model/treasury";

export {
  buildTreasuryDentistInformation,
  buildTreasuryFinancialSummary,
  buildTreasurySummary,
  treasurySummaryArgs,
  type TreasurySummaryArgs,
} from "./model/treasury";

export const getSummary = clinicQuery({
  args: treasurySummaryArgs,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREASURY_READ);

    return await buildTreasurySummary(ctx, args);
  },
});
