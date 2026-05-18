import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  clinicQuery,
  requireClinicPermission,
  type ClinicQueryCtx,
} from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator as baseSortOrderValidator } from "./lib/validators";
import {
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule,
  type SortOrder,
} from "./lib/listing";
import { isActiveMember } from "./model/authz/membership";
import { findDentistByMember } from "./model/authz/dentist";
import { formatUserDisplayName } from "./model/users";
import { patientName } from "./model/clinical/common";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";
import {
  financialAggregatesReady,
  getFinancialCounter,
  listFinancialCountersForScope,
  listPaymentFactsInPaidAtRange,
} from "./model/financialAggregates";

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

function inPaidRange(
  paidAt: number,
  startMs: number | null,
  endMs: number | null,
): boolean {
  if (startMs !== null && paidAt < startMs) {
    return false;
  }
  if (endMs !== null && paidAt > endMs) {
    return false;
  }

  return true;
}

function inMsRange(
  t: number,
  startMs: number | null,
  endMs: number | null,
): boolean {
  if (startMs !== null && t < startMs) {
    return false;
  }
  if (endMs !== null && t > endMs) {
    return false;
  }
  return true;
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

function matchesTransactionFilterRule(
  row: TransactionRow,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "invoiceNumber":
      return matchesStringRule(row.invoiceNumber, rule.operator, rule.value);
    case "totalAmount": {
      const n = parseFloat(row.totalAmount);
      return matchesNumberRule(
        Number.isFinite(n) ? n : null,
        rule.operator,
        rule.value,
      );
    }
    case "clinicShare": {
      const n = parseFloat(row.clinicShare);
      return matchesNumberRule(
        Number.isFinite(n) ? n : null,
        rule.operator,
        rule.value,
      );
    }
    case "dentistShare": {
      const n = parseFloat(row.dentistShare);
      return matchesNumberRule(
        Number.isFinite(n) ? n : null,
        rule.operator,
        rule.value,
      );
    }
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
      return (left.totalEarnings - right.totalEarnings) * dir;
    default:
      return (left.totalEarnings - right.totalEarnings) * dir;
  }
}

type DentistAggRowSort =
  | "dentistName"
  | "commissionRate"
  | "visitCount"
  | "totalEarnings"
  | undefined;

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
    case "totalAmount": {
      const a = parseFloat(left.totalAmount);
      const b = parseFloat(right.totalAmount);
      return (a - b) * dir;
    }
    case "clinicShare": {
      const a = parseFloat(left.clinicShare);
      const b = parseFloat(right.clinicShare);
      return (a - b) * dir;
    }
    case "dentistShare": {
      const a = parseFloat(left.dentistShare);
      const b = parseFloat(right.dentistShare);
      return (a - b) * dir;
    }
    case "createdAt":
    case "receivedAt":
    default:
      return (Date.parse(left.receivedAt) - Date.parse(right.receivedAt)) * dir;
  }
}

type TransactionRowSort =
  | "createdAt"
  | "receivedAt"
  | "invoiceNumber"
  | "totalAmount"
  | "clinicShare"
  | "dentistShare"
  | undefined;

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
    const name = formatUserDisplayName(user);
    dentistNameById.set(d._id, name);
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
  const visits =
    startMs !== null && endMs !== null
      ? await ctx.db
          .query("visits")
          .withIndex("by_clinic_created_at", (q) =>
            q
              .eq("clinicId", ctx.clinicId)
              .gte("createdAt", startMs)
              .lte("createdAt", endMs),
          )
          .collect()
      : startMs !== null
        ? await ctx.db
            .query("visits")
            .withIndex("by_clinic_created_at", (q) =>
              q.eq("clinicId", ctx.clinicId).gte("createdAt", startMs),
            )
            .collect()
        : endMs !== null
          ? await ctx.db
              .query("visits")
              .withIndex("by_clinic_created_at", (q) =>
                q.eq("clinicId", ctx.clinicId).lte("createdAt", endMs),
              )
              .collect()
          : await ctx.db
              .query("visits")
              .withIndex("by_clinic_created_at", (q) =>
                q.eq("clinicId", ctx.clinicId),
              )
              .collect();

  for (const visit of visits) {
    if (visit.deletedAt !== undefined) {
      continue;
    }
    if (
      (startMs !== null || endMs !== null) &&
      !inMsRange(visit.createdAt, startMs, endMs)
    ) {
      continue;
    }
    const c = visitCountByDentist.get(visit.dentistId) ?? 0;
    visitCountByDentist.set(visit.dentistId, c + 1);
  }

  for (const d of liveDentists) {
    if (!visitCountByDentist.has(d._id)) {
      visitCountByDentist.set(d._id, 0);
    }
  }

  return visitCountByDentist;
}

async function loadClinicPaymentsInPaidAtRange(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
): Promise<Doc<"payments">[]> {
  if (startMs !== null && endMs !== null) {
    return ctx.db
      .query("payments")
      .withIndex("by_clinic_paid_at", (q) =>
        q
          .eq("clinicId", ctx.clinicId)
          .gte("paidAt", startMs)
          .lte("paidAt", endMs),
      )
      .collect();
  }
  if (startMs !== null) {
    return ctx.db
      .query("payments")
      .withIndex("by_clinic_paid_at", (q) =>
        q.eq("clinicId", ctx.clinicId).gte("paidAt", startMs),
      )
      .collect();
  }
  if (endMs !== null) {
    return ctx.db
      .query("payments")
      .withIndex("by_clinic_paid_at", (q) =>
        q.eq("clinicId", ctx.clinicId).lte("paidAt", endMs),
      )
      .collect();
  }

  return ctx.db
    .query("payments")
    .withIndex("by_clinic_paid_at", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();
}

async function aggregateTreasuryPaymentMetrics(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
  commissionFractionById: Map<Id<"dentists">, number>,
  options: { includeTransactionRows: boolean },
): Promise<{
  totalRevenue: number;
  clinicRevenue: number;
  dentistPayouts: number;
  earningsByDentist: Map<Id<"dentists">, number>;
  transactions: TransactionRow[];
}> {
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
    let totalRevenue = 0;
    let clinicRevenue = 0;
    let dentistPayouts = 0;
    const earningsByDentist = new Map<Id<"dentists">, number>();
    const transactions: TransactionRow[] = [];

    for (const fact of facts) {
      if (fact.invoiceDeletedAt !== undefined || fact.effectiveAmount <= 0) {
        continue;
      }
      if (!inPaidRange(fact.paidAt, startMs, endMs)) {
        continue;
      }

      const ratePercent = commissionFractionById.get(fact.dentistId) ?? 0;
      const amount = fact.effectiveAmount;
      const dentistShareGross = (amount * ratePercent) / 100;
      const clinicShareGross = amount - dentistShareGross;

      totalRevenue += amount;
      dentistPayouts += dentistShareGross;
      clinicRevenue += clinicShareGross;
      earningsByDentist.set(
        fact.dentistId,
        (earningsByDentist.get(fact.dentistId) ?? 0) + dentistShareGross,
      );

      if (options.includeTransactionRows) {
        transactions.push({
          paymentId: fact.paymentId,
          invoiceId: fact.invoiceId,
          invoiceNumber: fact.invoiceNumber,
          patientName: fact.patientName,
          totalAmount: moneyString(amount),
          clinicShare: moneyString(clinicShareGross),
          dentistShare: moneyString(dentistShareGross),
          receivedAt: new Date(fact.paidAt).toISOString(),
        });
      }
    }

    return {
      totalRevenue,
      clinicRevenue,
      dentistPayouts,
      earningsByDentist,
      transactions,
    };
  }

  const payments = await loadClinicPaymentsInPaidAtRange(ctx, startMs, endMs);
  const invoiceCache = new Map<Id<"invoices">, Doc<"invoices"> | null>();

  async function getCachedInvoice(invoiceId: Id<"invoices">) {
    if (invoiceCache.has(invoiceId)) {
      return invoiceCache.get(invoiceId)!;
    }
    const inv = await ctx.db.get(invoiceId);
    invoiceCache.set(invoiceId, inv);
    return inv;
  }

  let totalRevenue = 0;
  let clinicRevenue = 0;
  let dentistPayouts = 0;
  const earningsByDentist = new Map<Id<"dentists">, number>();
  const transactions: TransactionRow[] = [];

  for (const payment of payments) {
    if (payment.effectiveAmount <= 0) {
      continue;
    }
    if (!inPaidRange(payment.paidAt, startMs, endMs)) {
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

    const ratePercent = commissionFractionById.get(invoice.dentistId) ?? 0;
    const amount = payment.effectiveAmount;
    const dentistShareGross = (amount * ratePercent) / 100;
    const clinicShareGross = amount - dentistShareGross;

    totalRevenue += amount;
    dentistPayouts += dentistShareGross;
    clinicRevenue += clinicShareGross;

    const did = invoice.dentistId;
    earningsByDentist.set(
      did,
      (earningsByDentist.get(did) ?? 0) + dentistShareGross,
    );

    if (options.includeTransactionRows) {
      const patient = await ctx.db.get(invoice.patientId);
      const pName = patient ? patientName(patient) : "";
      transactions.push({
        paymentId: payment._id,
        invoiceId: invoice._id,
        invoiceNumber: String(invoice.invoiceNumber),
        patientName: pName,
        totalAmount: moneyString(amount),
        clinicShare: moneyString(clinicShareGross),
        dentistShare: moneyString(dentistShareGross),
        receivedAt: new Date(payment.paidAt).toISOString(),
      });
    }
  }

  return {
    totalRevenue,
    clinicRevenue,
    dentistPayouts,
    earningsByDentist,
    transactions,
  };
}

async function sumTreasuryExpenses(
  ctx: ClinicQueryCtx,
  startMs: number | null,
  endMs: number | null,
): Promise<number> {
  const expenses =
    startMs !== null && endMs !== null
      ? await ctx.db
          .query("expenses")
          .withIndex("by_clinic_created_at", (q) =>
            q
              .eq("clinicId", ctx.clinicId)
              .gte("createdAt", startMs)
              .lte("createdAt", endMs),
          )
          .collect()
      : startMs !== null
        ? await ctx.db
            .query("expenses")
            .withIndex("by_clinic_created_at", (q) =>
              q.eq("clinicId", ctx.clinicId).gte("createdAt", startMs),
            )
            .collect()
        : endMs !== null
          ? await ctx.db
              .query("expenses")
              .withIndex("by_clinic_created_at", (q) =>
                q.eq("clinicId", ctx.clinicId).lte("createdAt", endMs),
              )
              .collect()
          : await ctx.db
              .query("expenses")
              .withIndex("by_clinic_created_at", (q) =>
                q.eq("clinicId", ctx.clinicId),
              )
              .collect();
  const visible = expenses.filter((e) => e.deletedAt === undefined);
  let totalExpenses = 0;
  for (const e of visible) {
    if (
      (startMs !== null || endMs !== null) &&
      !inMsRange(e.createdAt, startMs, endMs)
    ) {
      continue;
    }
    totalExpenses += e.totalAmount;
  }
  return totalExpenses;
}

export async function buildTreasuryDentistInformation(
  ctx: ClinicQueryCtx,
  args: TreasurySummaryArgs,
) {
  const { startMs, endMs } = parseOptionalRangeMs(args.startDate, args.endDate);
  const dentistSortOrder: SortOrder = args.dentistSortOrder ?? "desc";
  const dentistFilterNode = parseFilterNode(args.filter);
  const liveDentists = await listLiveDentistDocsForClinic(ctx);
  const { dentistNameById, commissionFractionById } =
    await buildDentistMetadataMaps(ctx, liveDentists);
  const visitCountByDentist = await countTreasuryVisitsByDentist(
    ctx,
    startMs,
    endMs,
    liveDentists,
  );
  const paymentMetrics = await aggregateTreasuryPaymentMetrics(
    ctx,
    startMs,
    endMs,
    commissionFractionById,
    { includeTransactionRows: false },
  );

  const byDentistAgg: DentistAggRow[] = liveDentists.map((d) => {
    const name = dentistNameById.get(d._id) ?? "";

    return {
      dentistId: d._id,
      dentistName: name,
      commissionRate: d.commissionRate,
      totalEarnings: paymentMetrics.earningsByDentist.get(d._id) ?? 0,
      procedureCount: visitCountByDentist.get(d._id) ?? 0,
    };
  });

  const dentistSortBy: DentistAggRowSort =
    args.dentistSortBy ?? "totalEarnings";
  byDentistAgg.sort((a, b) =>
    compareDentistRows(a, b, dentistSortBy, dentistSortOrder),
  );

  let dentistFiltered = byDentistAgg.filter((row) =>
    matchesDentistSearch(row, args.search),
  );
  dentistFiltered = dentistFiltered.filter((row) =>
    matchesFilterNode(row, dentistFilterNode, matchesDentistFilterRule),
  );

  return {
    byDentist: dentistFiltered.map((row) => ({
      dentistId: row.dentistId,
      dentistName: row.dentistName,
      commissionRate: row.commissionRate,
      totalEarnings: moneyString(row.totalEarnings),
      procedureCount: row.procedureCount,
    })),
  };
}

export async function buildTreasuryFinancialSummary(
  ctx: ClinicQueryCtx,
  args: TreasurySummaryArgs,
) {
  const { startMs, endMs } = parseOptionalRangeMs(args.startDate, args.endDate);
  const transactionSortOrder: SortOrder = args.transactionSortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const liveDentists = await listLiveDentistDocsForClinic(ctx);
  const { commissionFractionById } = await buildDentistMetadataMaps(
    ctx,
    liveDentists,
  );
  const paymentMetrics = await aggregateTreasuryPaymentMetrics(
    ctx,
    startMs,
    endMs,
    commissionFractionById,
    { includeTransactionRows: true },
  );
  const totalExpenses = await sumTreasuryExpenses(ctx, startMs, endMs);
  const netClinicRevenue = paymentMetrics.clinicRevenue - totalExpenses;
  const transactionSortBy: TransactionRowSort =
    args.transactionSortBy ?? "receivedAt";

  let txFiltered = paymentMetrics.transactions.filter((row) =>
    matchesTransactionSearch(row, args.search),
  );
  txFiltered = txFiltered.filter((row) =>
    matchesFilterNode(row, filterNode, matchesTransactionFilterRule),
  );
  txFiltered = txFiltered
    .sort((a, b) =>
      compareTransactionRows(a, b, transactionSortBy, transactionSortOrder),
    )
    .slice(0, MAX_TRANSACTIONS_RETURNED);

  return {
    totalRevenue: moneyString(paymentMetrics.totalRevenue),
    clinicRevenue: moneyString(paymentMetrics.clinicRevenue),
    dentistPayouts: moneyString(paymentMetrics.dentistPayouts),
    totalExpenses: moneyString(totalExpenses),
    netClinicRevenue: moneyString(netClinicRevenue),
    recentTransactions: txFiltered,
  };
}

export async function buildTreasurySummary(
  ctx: ClinicQueryCtx,
  args: TreasurySummaryArgs,
) {
  const { startMs, endMs } = parseOptionalRangeMs(args.startDate, args.endDate);
  const dentistSortOrder: SortOrder = args.dentistSortOrder ?? "desc";
  const transactionSortOrder: SortOrder = args.transactionSortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const liveDentists = await listLiveDentistDocsForClinic(ctx);
  const { dentistNameById, commissionFractionById } =
    await buildDentistMetadataMaps(ctx, liveDentists);
  const visitCountByDentist = await countTreasuryVisitsByDentist(
    ctx,
    startMs,
    endMs,
    liveDentists,
  );
  const paymentMetrics = await aggregateTreasuryPaymentMetrics(
    ctx,
    startMs,
    endMs,
    commissionFractionById,
    { includeTransactionRows: true },
  );
  const totalExpenses = await sumTreasuryExpenses(ctx, startMs, endMs);
  const netClinicRevenue = paymentMetrics.clinicRevenue - totalExpenses;

  const byDentistAgg: DentistAggRow[] = liveDentists.map((d) => {
    const name = dentistNameById.get(d._id) ?? "";

    return {
      dentistId: d._id,
      dentistName: name,
      commissionRate: d.commissionRate,
      totalEarnings: paymentMetrics.earningsByDentist.get(d._id) ?? 0,
      procedureCount: visitCountByDentist.get(d._id) ?? 0,
    };
  });

  const dentistSortBy: DentistAggRowSort =
    args.dentistSortBy ?? "totalEarnings";
  byDentistAgg.sort((a, b) =>
    compareDentistRows(a, b, dentistSortBy, dentistSortOrder),
  );

  let dentistFiltered = byDentistAgg.filter((row) =>
    matchesDentistSearch(row, args.search),
  );
  dentistFiltered = dentistFiltered.filter((row) =>
    matchesFilterNode(row, filterNode, matchesDentistFilterRule),
  );

  const transactionSortBy: TransactionRowSort =
    args.transactionSortBy ?? "receivedAt";

  let txFiltered = paymentMetrics.transactions.filter((row) =>
    matchesTransactionSearch(row, args.search),
  );
  txFiltered = txFiltered.filter((row) =>
    matchesFilterNode(row, filterNode, matchesTransactionFilterRule),
  );
  txFiltered = txFiltered
    .sort((a, b) =>
      compareTransactionRows(a, b, transactionSortBy, transactionSortOrder),
    )
    .slice(0, MAX_TRANSACTIONS_RETURNED);

  return {
    totalRevenue: moneyString(paymentMetrics.totalRevenue),
    clinicRevenue: moneyString(paymentMetrics.clinicRevenue),
    dentistPayouts: moneyString(paymentMetrics.dentistPayouts),
    totalExpenses: moneyString(totalExpenses),
    netClinicRevenue: moneyString(netClinicRevenue),
    byDentist: dentistFiltered.map((row) => ({
      dentistId: row.dentistId,
      dentistName: row.dentistName,
      commissionRate: row.commissionRate,
      totalEarnings: moneyString(row.totalEarnings),
      procedureCount: row.procedureCount,
    })),
    recentTransactions: txFiltered,
  };
}

export const getSummary = clinicQuery({
  args: treasurySummaryArgs,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.TREASURY_READ);

    return await buildTreasurySummary(ctx, args);
  },
});
