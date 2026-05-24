import { clinicQuery, requireClinicPermission } from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  buildExpenseDetailedPage,
  expenseDetailedPageArgs,
} from "./expenses";
import {
  buildTreasuryDentistInformation,
  buildTreasuryFinancialSummary,
  treasurySummaryArgs,
} from "./treasury";

export const getDentistInformation = clinicQuery({
  args: treasurySummaryArgs,
  handler: (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.CLINIC_DENTIST_INFORMATION);
    return buildTreasuryDentistInformation(ctx, args);
  },
});

export const getFinancialSummary = clinicQuery({
  args: treasurySummaryArgs,
  handler: (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.CLINIC_FINANCIALS);
    return buildTreasuryFinancialSummary(ctx, args);
  },
});

export const listFinancialExpenses = clinicQuery({
  args: expenseDetailedPageArgs,
  handler: (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.CLINIC_FINANCIALS);
    return buildExpenseDetailedPage(ctx, args);
  },
});
