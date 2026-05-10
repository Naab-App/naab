import { v } from 'convex/values';
import { clinicQuery, requireClinicPermission } from './functions';
import { expenseCategoryValidator } from './lib/clinical';
import { PERMISSIONS } from './lib/rbac/constants';
import { sortOrderValidator } from './lib/validators';
import { buildExpenseDetailedPage } from './expenses';
import {
  buildTreasuryDentistInformation,
  buildTreasuryFinancialSummary,
  treasurySummaryArgs
} from './treasury';

const expenseSortByValidator = v.union(
  v.literal('category'),
  v.literal('totalAmount'),
  v.literal('createdAt')
);

export const getDentistInformation = clinicQuery({
  args: treasurySummaryArgs,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.CLINIC_DENTIST_INFORMATION);

    return await buildTreasuryDentistInformation(ctx, args);
  }
});

export const getFinancialSummary = clinicQuery({
  args: treasurySummaryArgs,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.CLINIC_FINANCIALS);

    return await buildTreasuryFinancialSummary(ctx, args);
  }
});

export const listFinancialExpenses = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    category: v.optional(expenseCategoryValidator),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(expenseSortByValidator),
    sortOrder: v.optional(sortOrderValidator)
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.CLINIC_FINANCIALS);

    return await buildExpenseDetailedPage(ctx, args);
  }
});
