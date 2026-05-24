import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { ClinicQueryCtx } from "../functions";
import {
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule,
  type SortOrder,
} from "../lib/listing";
import { sortOrderValidator as baseSortOrderValidator } from "../lib/validators";
import { isActiveMember } from "./authz/membership";
import { findDentistByMember } from "./authz/dentist";
import { patientName } from "./clinical/common";
import { collectClinicPaymentsInPaidAtBounds } from "./dashboard/financial";
import {
  financialAggregatesReady,
  getFinancialCounter,
  listFinancialCountersForScope,
  listPaymentFactsInPaidAtRange,
} from "./financialAggregates";
import { normalizeSearchTerm, searchTextIncludes } from "./searchText";
import { formatUserDisplayName } from "./users";

const MAX_TRANSACTIONS_RETURNED = 5000;

const dentistSortByValidator = v.optional(
  v.union(
    v.literal("dentistName"),
    v.literal("commissionRate"),
    v.literal("visitCount"),
    v.literal("totalEarnings"),
  ),
);

const transactionSortByValidator = v.optional(
  v.union(
    v.literal("createdAt"),
    v.literal("receivedAt"),
    v.literal("invoiceNumber"),
    v.literal("totalAmount"),
    v.literal("clinicShare"),
    v.literal("dentistShare"),
  ),
);

const sortOrderValidator = v.optional(baseSortOrderValidator);

export const treasurySummaryArgs = {
  startDate: v.optional(v.string()),
  endDate: v.optional(v.string()),
  search: v.optional(v.string()),
  filter: v.optional(v.string()),
  dentistSortBy: dentistSortByValidator,
  dentistSortOrder: sortOrderValidator,
  transactionSortBy: transactionSortByValidator,
  transactionSortOrder: sortOrderValidator,
};

type DentistAggRowSort =
  | "dentistName"
  | "commissionRate"
  | "visitCount"
  | "totalEarnings"
  | undefined;

type TransactionRowSort =
  | "createdAt"
  | "receivedAt"
  | "invoiceNumber"
  | "totalAmount"
  | "clinicShare"
  | "dentistShare"
  | undefined;

export interface TreasurySummaryArgs {
  startDate?: string;
  endDate?: string;
  search?: string;
  filter?: string;
  dentistSortBy?: Exclude<DentistAggRowSort, undefined>;
  dentistSortOrder?: SortOrder;
  transactionSortBy?: Exclude<TransactionRowSort, undefined>;
  transactionSortOrder?: SortOrder;
}

interface DentistAggRow {
  dentistId: string;
  dentistName: string;
  commissionRate: number;
  totalEarnings: number;
  procedureCount: number;
}

interface TransactionRow {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: string;
  clinicShare: string;
  dentistShare: string;
  receivedAt: string;
}

interface TreasuryPaymentMetrics {
  totalRevenue: number;
  clinicRevenue: number;
  dentistPayouts: number;
  earningsByDentist: Map<Id<"dentists">, number>;
  transactions: TransactionRow[];
}

function moneyString(value: number): string {
  return value.toFixed(2);
}

function parseOptionalRangeMs(
  startDate: string | undefined,
  endDate: string | undefined,
): { startMs: number | null; endMs: number | null } {
  const startMs =
    startDate && startDate.trim().length > 0 ? Date.parse(startDate) : null;
  const endMs =
    endDate && endDate.trim().length > 0 ? Date.parse(endDate) : null;

  return {
    startMs: startMs !== null && Number.isFinite(startMs) ? startMs : null,
    endMs: endMs !== null && Number.isFinite(endMs) ? endMs : null,
  };
}

async function collectVisitsInCreatedAtBounds(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
): Promise<Doc<"visits">[]> {
  return ctx.db
    .query("visits")
    .withIndex("by_clinic_created_at", (q) => {
      if (startMs !== null && endMs !== null) {
        return q
          .eq("clinicId", ctx.clinicId)
          .gte("createdAt", startMs)
          .lte("createdAt", endMs);
      }
      if (startMs !== null) {
        return q.eq("clinicId", ctx.clinicId).gte("createdAt", startMs);
      }
      if (endMs !== null) {
        return q.eq("clinicId", ctx.clinicId).lte("createdAt", endMs);
      }
      return q.eq("clinicId", ctx.clinicId);
    })
    .collect();
}

async function collectExpensesInCreatedAtBounds(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
): Promise<Doc<"expenses">[]> {
  return ctx.db
    .query("expenses")
    .withIndex("by_clinic_created_at", (q) => {
      if (startMs !== null && endMs !== null) {
        return q
          .eq("clinicId", ctx.clinicId)
          .gte("createdAt", startMs)
          .lte("createdAt", endMs);
      }
      if (startMs !== null) {
        return q.eq("clinicId", ctx.clinicId).gte("createdAt", startMs);
      }
      if (endMs !== null) {
        return q.eq("clinicId", ctx.clinicId).lte("createdAt", endMs);
      }
      return q.eq("clinicId", ctx.clinicId);
    })
    .collect();
}

function matchesDentistFilterRule(
  row: DentistAggRow,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "dentistName":
      return matchesStringRule(row.dentistName, rule.operator, rule.value);
    case "commissionRate":
      return matchesNumberRule(row.commissionRate, rule.operator, rule.value);
    case "procedureCount":
      return matchesNumberRule(row.procedureCount, rule.operator, rule.value);
    case "totalEarnings":
      return matchesNumberRule(row.totalEarnings, rule.operator, rule.value);
    default:
      return true;
  }
}

function parseMoneyField(value: string): number | null {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function matchesTransactionFilterRule(
  row: TransactionRow,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "invoiceNumber":
      return matchesStringRule(row.invoiceNumber, rule.operator, rule.value);
    case "totalAmount":
      return matchesNumberRule(
        parseMoneyField(row.totalAmount),
        rule.operator,
        rule.value,
      );
    case "clinicShare":
      return matchesNumberRule(
        parseMoneyField(row.clinicShare),
        rule.operator,
        rule.value,
      );
    case "dentistShare":
      return matchesNumberRule(
        parseMoneyField(row.dentistShare),
        rule.operator,
        rule.value,
      );
    case "receivedAt":
      return matchesDateRule(row.receivedAt, rule.operator, rule.value);
    default:
      return true;
  }
}

function compareDentistRows(
  left: DentistAggRow,
  right: DentistAggRow,
  sortBy: DentistAggRowSort,
  order: SortOrder,
): number {
  const dir = order === "asc" ? 1 : -1;

  switch (sortBy) {
    case "dentistName":
      return left.dentistName.localeCompare(right.dentistName) * dir;
    case "commissionRate":
      return (left.commissionRate - right.commissionRate) * dir;
    case "visitCount":
      return (left.procedureCount - right.procedureCount) * dir;
    case "totalEarnings":
    default:
      return (left.totalEarnings - right.totalEarnings) * dir;
  }
}

function compareTransactionRows(
  left: TransactionRow,
  right: TransactionRow,
  sortBy: TransactionRowSort,
  order: SortOrder,
): number {
  const dir = order === "asc" ? 1 : -1;

  switch (sortBy) {
    case "invoiceNumber":
      return left.invoiceNumber.localeCompare(right.invoiceNumber) * dir;
    case "totalAmount":
      return (
        (parseFloat(left.totalAmount) - parseFloat(right.totalAmount)) * dir
      );
    case "clinicShare":
      return (parseFloat(left.clinicShare) - parseFloat(right.clinicShare)) * dir;
    case "dentistShare":
      return (
        (parseFloat(left.dentistShare) - parseFloat(right.dentistShare)) * dir
      );
    case "createdAt":
    case "receivedAt":
    default:
      return (Date.parse(left.receivedAt) - Date.parse(right.receivedAt)) * dir;
  }
}

function matchesDentistSearch(row: DentistAggRow, search: string | undefined) {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return searchTextIncludes(row.dentistName, needle);
}

function matchesTransactionSearch(
  row: TransactionRow,
  search: string | undefined,
) {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  return searchTextIncludes(
    [
      row.invoiceNumber,
      row.patientName,
      row.totalAmount,
      row.clinicShare,
      row.dentistShare,
      row.receivedAt,
    ].join(" "),
    needle,
  );
}

async function listLiveDentistDocsForClinic(ctx: ClinicQueryCtx) {
  const members = await ctx.db
    .query("clinicMembers")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();
  const active = members.filter(
    (m) => m.deletedAt === undefined && isActiveMember(m),
  );

  const out: Doc<"dentists">[] = [];
  for (const member of active) {
    const dentist = await findDentistByMember(ctx, member._id);
    if (dentist && dentist.deletedAt === undefined) {
      out.push(dentist);
    }
  }

  return out;
}

async function buildDentistMetadataMaps(
  ctx: ClinicQueryCtx,
  liveDentists: Doc<"dentists">[],
): Promise<{
  dentistNameById: Map<Id<"dentists">, string>;
  commissionFractionById: Map<Id<"dentists">, number>;
}> {
  const dentistNameById = new Map<Id<"dentists">, string>();
  const commissionFractionById = new Map<Id<"dentists">, number>();

  for (const d of liveDentists) {
    const member = await ctx.db.get(d.memberId);
    if (!member) {
      continue;
    }
    const user = await ctx.db.get(member.userId);
    dentistNameById.set(d._id, formatUserDisplayName(user));
    commissionFractionById.set(d._id, d.commissionRate);
  }

  return { dentistNameById, commissionFractionById };
}

async function countTreasuryVisitsByDentist(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
  liveDentists: Doc<"dentists">[],
): Promise<Map<Id<"dentists">, number>> {
  const visitCountByDentist = new Map<Id<"dentists">, number>();
  const visits = await collectVisitsInCreatedAtBounds(ctx, startMs, endMs);

  for (const visit of visits) {
    if (visit.deletedAt !== undefined) {
      continue;
    }
    visitCountByDentist.set(
      visit.dentistId,
      (visitCountByDentist.get(visit.dentistId) ?? 0) + 1,
    );
  }

  for (const d of liveDentists) {
    if (!visitCountByDentist.has(d._id)) {
      visitCountByDentist.set(d._id, 0);
    }
  }

  return visitCountByDentist;
}

function applyPaymentShare(
  amount: number,
  dentistId: Id<"dentists">,
  commissionFractionById: Map<Id<"dentists">, number>,
  totals: Pick<
    TreasuryPaymentMetrics,
  "totalRevenue" | "clinicRevenue" | "dentistPayouts" | "earningsByDentist"
  >,
) {
  const ratePercent = commissionFractionById.get(dentistId) ?? 0;
  const dentistShareGross = (amount * ratePercent) / 100;
  const clinicShareGross = amount - dentistShareGross;

  totals.totalRevenue += amount;
  totals.dentistPayouts += dentistShareGross;
  totals.clinicRevenue += clinicShareGross;
  totals.earningsByDentist.set(
    dentistId,
    (totals.earningsByDentist.get(dentistId) ?? 0) + dentistShareGross,
  );

  return { dentistShareGross, clinicShareGross };
}

async function aggregateTreasuryPaymentMetrics(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
  commissionFractionById: Map<Id<"dentists">, number>,
  options: { includeTransactionRows: boolean },
): Promise<TreasuryPaymentMetrics> {
  if (await financialAggregatesReady(ctx, ctx.clinicId)) {
    if (
      startMs === null &&
      endMs === null &&
      options.includeTransactionRows === false
    ) {
      const [clinicCounter, dentistCounters] = await Promise.all([
        getFinancialCounter(ctx, { clinicId: ctx.clinicId }),
        listFinancialCountersForScope(ctx, ctx.clinicId, "dentist"),
      ]);
      const earningsByDentist = new Map<Id<"dentists">, number>();
      let dentistPayouts = 0;

      for (const counter of dentistCounters) {
        if (!counter.dentistId) {
          continue;
        }
        const ratePercent = commissionFractionById.get(counter.dentistId) ?? 0;
        const dentistShareGross = (counter.paymentTotal * ratePercent) / 100;
        dentistPayouts += dentistShareGross;
        earningsByDentist.set(counter.dentistId, dentistShareGross);
      }

      const totalRevenue = clinicCounter?.paymentTotal ?? 0;

      return {
        totalRevenue,
        clinicRevenue: totalRevenue - dentistPayouts,
        dentistPayouts,
        earningsByDentist,
        transactions: [],
      };
    }

    const facts = await listPaymentFactsInPaidAtRange(
      ctx,
      ctx.clinicId,
      startMs,
      endMs,
    );
    const totals: TreasuryPaymentMetrics = {
      totalRevenue: 0,
      clinicRevenue: 0,
      dentistPayouts: 0,
      earningsByDentist: new Map(),
      transactions: [],
    };

    for (const fact of facts) {
      if (fact.invoiceDeletedAt !== undefined || fact.effectiveAmount <= 0) {
        continue;
      }

      const { dentistShareGross, clinicShareGross } = applyPaymentShare(
        fact.effectiveAmount,
        fact.dentistId,
        commissionFractionById,
        totals,
      );

      if (options.includeTransactionRows) {
        totals.transactions.push({
          paymentId: fact.paymentId,
          invoiceId: fact.invoiceId,
          invoiceNumber: fact.invoiceNumber,
          patientName: fact.patientName,
          totalAmount: moneyString(fact.effectiveAmount),
          clinicShare: moneyString(clinicShareGross),
          dentistShare: moneyString(dentistShareGross),
          receivedAt: new Date(fact.paidAt).toISOString(),
        });
      }
    }

    return totals;
  }

  const payments = await collectClinicPaymentsInPaidAtBounds(
    ctx,
    startMs,
    endMs,
  );
  const invoiceCache = new Map<Id<"invoices">, Doc<"invoices"> | null>();

  async function getCachedInvoice(invoiceId: Id<"invoices">) {
    if (invoiceCache.has(invoiceId)) {
      return invoiceCache.get(invoiceId)!;
    }
    const inv = await ctx.db.get(invoiceId);
    invoiceCache.set(invoiceId, inv);
    return inv;
  }

  const totals: TreasuryPaymentMetrics = {
    totalRevenue: 0,
    clinicRevenue: 0,
    dentistPayouts: 0,
    earningsByDentist: new Map(),
    transactions: [],
  };

  for (const payment of payments) {
    if (payment.effectiveAmount <= 0) {
      continue;
    }
    const invoice = await getCachedInvoice(payment.invoiceId);
    if (
      !invoice ||
      invoice.deletedAt !== undefined ||
      invoice.clinicId !== ctx.clinicId
    ) {
      continue;
    }

    const { dentistShareGross, clinicShareGross } = applyPaymentShare(
      payment.effectiveAmount,
      invoice.dentistId,
      commissionFractionById,
      totals,
    );

    if (options.includeTransactionRows) {
      const patient = await ctx.db.get(invoice.patientId);
      totals.transactions.push({
        paymentId: payment._id,
        invoiceId: invoice._id,
        invoiceNumber: String(invoice.invoiceNumber),
        patientName: patient ? patientName(patient) : "",
        totalAmount: moneyString(payment.effectiveAmount),
        clinicShare: moneyString(clinicShareGross),
        dentistShare: moneyString(dentistShareGross),
        receivedAt: new Date(payment.paidAt).toISOString(),
      });
    }
  }

  return totals;
}

async function sumTreasuryExpenses(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
): Promise<number> {
  const expenses = await collectExpensesInCreatedAtBounds(ctx, startMs, endMs);
  let totalExpenses = 0;
  for (const expense of expenses) {
    if (expense.deletedAt === undefined) {
      totalExpenses += expense.totalAmount;
    }
  }
  return totalExpenses;
}

function buildDentistAggRows(
  liveDentists: Doc<"dentists">[],
  dentistNameById: Map<Id<"dentists">, string>,
  earningsByDentist: Map<Id<"dentists">, number>,
  visitCountByDentist: Map<Id<"dentists">, number>,
): DentistAggRow[] {
  return liveDentists.map((d) => ({
    dentistId: d._id,
    dentistName: dentistNameById.get(d._id) ?? "",
    commissionRate: d.commissionRate,
    totalEarnings: earningsByDentist.get(d._id) ?? 0,
    procedureCount: visitCountByDentist.get(d._id) ?? 0,
  }));
}

function filterAndSortDentistRows(
  rows: DentistAggRow[],
  args: TreasurySummaryArgs,
): DentistAggRow[] {
  const dentistSortBy: DentistAggRowSort =
    args.dentistSortBy ?? "totalEarnings";
  const dentistSortOrder: SortOrder = args.dentistSortOrder ?? "desc";
  const dentistFilterNode = parseFilterNode(args.filter);

  return [...rows]
    .sort((a, b) => compareDentistRows(a, b, dentistSortBy, dentistSortOrder))
    .filter((row) => matchesDentistSearch(row, args.search))
    .filter((row) =>
      matchesFilterNode(row, dentistFilterNode, matchesDentistFilterRule),
    );
}

function filterAndSortTransactionRows(
  transactions: TransactionRow[],
  args: TreasurySummaryArgs,
): TransactionRow[] {
  const transactionSortBy: TransactionRowSort =
    args.transactionSortBy ?? "receivedAt";
  const transactionSortOrder: SortOrder = args.transactionSortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);

  return transactions
    .filter((row) => matchesTransactionSearch(row, args.search))
    .filter((row) =>
      matchesFilterNode(row, filterNode, matchesTransactionFilterRule),
    )
    .sort((a, b) =>
      compareTransactionRows(a, b, transactionSortBy, transactionSortOrder),
    )
    .slice(0, MAX_TRANSACTIONS_RETURNED);
}

function formatDentistRows(rows: DentistAggRow[]) {
  return rows.map((row) => ({
    dentistId: row.dentistId,
    dentistName: row.dentistName,
    commissionRate: row.commissionRate,
    totalEarnings: moneyString(row.totalEarnings),
    procedureCount: row.procedureCount,
  }));
}

export async function buildTreasuryDentistInformation(
  ctx: ClinicQueryCtx,
  args: TreasurySummaryArgs,
) {
  const { startMs, endMs } = parseOptionalRangeMs(args.startDate, args.endDate);
  const liveDentists = await listLiveDentistDocsForClinic(ctx);
  const { dentistNameById, commissionFractionById } =
    await buildDentistMetadataMaps(ctx, liveDentists);
  const [visitCountByDentist, paymentMetrics] = await Promise.all([
    countTreasuryVisitsByDentist(ctx, startMs, endMs, liveDentists),
    aggregateTreasuryPaymentMetrics(
      ctx,
      startMs,
      endMs,
      commissionFractionById,
      { includeTransactionRows: false },
    ),
  ]);

  const dentistRows = filterAndSortDentistRows(
    buildDentistAggRows(
      liveDentists,
      dentistNameById,
      paymentMetrics.earningsByDentist,
      visitCountByDentist,
    ),
    args,
  );

  return { byDentist: formatDentistRows(dentistRows) };
}

export async function buildTreasuryFinancialSummary(
  ctx: ClinicQueryCtx,
  args: TreasurySummaryArgs,
) {
  const { startMs, endMs } = parseOptionalRangeMs(args.startDate, args.endDate);
  const liveDentists = await listLiveDentistDocsForClinic(ctx);
  const { commissionFractionById } = await buildDentistMetadataMaps(
    ctx,
    liveDentists,
  );
  const [paymentMetrics, totalExpenses] = await Promise.all([
    aggregateTreasuryPaymentMetrics(
      ctx,
      startMs,
      endMs,
      commissionFractionById,
      { includeTransactionRows: true },
    ),
    sumTreasuryExpenses(ctx, startMs, endMs),
  ]);

  return {
    totalRevenue: moneyString(paymentMetrics.totalRevenue),
    clinicRevenue: moneyString(paymentMetrics.clinicRevenue),
    dentistPayouts: moneyString(paymentMetrics.dentistPayouts),
    totalExpenses: moneyString(totalExpenses),
    netClinicRevenue: moneyString(paymentMetrics.clinicRevenue - totalExpenses),
    recentTransactions: filterAndSortTransactionRows(
      paymentMetrics.transactions,
      args,
    ),
  };
}

export async function buildTreasurySummary(
  ctx: ClinicQueryCtx,
  args: TreasurySummaryArgs,
) {
  const { startMs, endMs } = parseOptionalRangeMs(args.startDate, args.endDate);
  const liveDentists = await listLiveDentistDocsForClinic(ctx);
  const { dentistNameById, commissionFractionById } =
    await buildDentistMetadataMaps(ctx, liveDentists);
  const [visitCountByDentist, paymentMetrics, totalExpenses] = await Promise.all([
    countTreasuryVisitsByDentist(ctx, startMs, endMs, liveDentists),
    aggregateTreasuryPaymentMetrics(
      ctx,
      startMs,
      endMs,
      commissionFractionById,
      { includeTransactionRows: true },
    ),
    sumTreasuryExpenses(ctx, startMs, endMs),
  ]);

  const dentistRows = filterAndSortDentistRows(
    buildDentistAggRows(
      liveDentists,
      dentistNameById,
      paymentMetrics.earningsByDentist,
      visitCountByDentist,
    ),
    args,
  );

  return {
    totalRevenue: moneyString(paymentMetrics.totalRevenue),
    clinicRevenue: moneyString(paymentMetrics.clinicRevenue),
    dentistPayouts: moneyString(paymentMetrics.dentistPayouts),
    totalExpenses: moneyString(totalExpenses),
    netClinicRevenue: moneyString(paymentMetrics.clinicRevenue - totalExpenses),
    byDentist: formatDentistRows(dentistRows),
    recentTransactions: filterAndSortTransactionRows(
      paymentMetrics.transactions,
      args,
    ),
  };
}
