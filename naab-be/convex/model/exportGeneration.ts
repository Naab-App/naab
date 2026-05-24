import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { AppError, ERROR_CODES, isAppError } from "../lib/errors";
import { formatInvoiceDisplayId } from "@naab/shared/invoice-display";
import {
  isDefined,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type BackendFilterRule,
} from "../lib/listing";
import { PERMISSIONS } from "../lib/rbac/constants";
import { invoiceScopeFor } from "./authz/dentist";
import { loadMemberContext } from "./authz/memberContext";
import { hasPermissionValue } from "@naab/shared/rbac";
import { listLiveVisitsForPlan } from "./clinical/common";
import { normalizeSearchTerm, searchTextIncludes } from "./searchText";
import {
  buildExpenseReadModel,
  buildInvoiceReadModel,
} from "./readModels";

type ExportJob = Doc<"exportJobs">;
type ExportScalar = boolean | number | string | null;
export type ExportRow = Record<string, ExportScalar>;

interface ExportColumn {
  key: string;
  header: string;
}

export interface ExportDataset {
  columns: ExportColumn[];
  rows: ExportRow[];
  fileName: string;
}

interface ExportScope {
  clinicId: Id<"clinics">;
  memberCtx: NonNullable<Awaited<ReturnType<typeof loadMemberContext>>>;
  job: ExportJob;
}

interface InvoiceBundle {
  detailed: Awaited<ReturnType<typeof buildInvoiceReadModel>>;
  branchIds: Id<"branches">[];
  branchNames: string[];
  rawPayments: Doc<"payments">[];
}

function buildCalendarCutoff(
  duration: ExportJob["duration"],
  anchorTimestamp: number,
): null | number {
  if (duration === "all_time") {
    return null;
  }

  const cursor = new Date(anchorTimestamp);

  switch (duration) {
    case "last_day":
      cursor.setDate(cursor.getDate() - 1);
      break;
    case "last_week":
      cursor.setDate(cursor.getDate() - 7);
      break;
    case "last_month":
      cursor.setMonth(cursor.getMonth() - 1);
      break;
    case "last_year":
      cursor.setFullYear(cursor.getFullYear() - 1);
      break;
    default:
      return null;
  }

  return cursor.getTime();
}

function sanitizeFileToken(value: string): string {
  const trimmed = value.trim().toLowerCase();
  const normalized = trimmed
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized.length > 0 ? normalized : "export";
}

function buildFileName(job: ExportJob): string {
  const stamp = new Date(job.createdAt)
    .toISOString()
    .replace(/:/g, "-")
    .replace(/\.\d{3}Z$/, "Z");

  return `${sanitizeFileToken(job.entityType)}-${stamp}.${job.format}`;
}

function rowMatchesSearch(row: ExportRow, search: null | string): boolean {
  if (!search) {
    return true;
  }

  return Object.values(row).some((value) => searchTextIncludes(value, search));
}

function rowMatchesRule(row: ExportRow, rule: BackendFilterRule): boolean {
  const value = row[rule.field];

  if (value === undefined) {
    return true;
  }

  if (typeof value === "number") {
    return matchesNumberRule(value, rule.operator, rule.value);
  }

  if (
    typeof value === "string" &&
    (rule.field.endsWith("At") || /^\d{4}-\d{2}-\d{2}T/.test(value))
  ) {
    return matchesDateRule(value, rule.operator, rule.value);
  }

  return matchesStringRule(
    value === null ? null : String(value),
    rule.operator,
    rule.value,
  );
}

function filterExportRows(rows: ExportRow[], job: ExportJob): ExportRow[] {
  const search = normalizeSearchTerm(job.search);
  const filterNode = parseFilterNode(job.filtersJson);

  return rows
    .filter((row) => rowMatchesSearch(row, search))
    .filter((row) => matchesFilterNode(row, filterNode, rowMatchesRule));
}

export function buildExportFailureMessage(error: unknown): string {
  if (isAppError(error)) {
    switch (error.code) {
      case ERROR_CODES.INSUFFICIENT_PERMISSIONS:
        return "Export access is no longer available.";
      case ERROR_CODES.NOT_A_CLINIC_MEMBER:
        return "Export requester is no longer a clinic member.";
      case ERROR_CODES.EXPORT_JOB_NOT_FOUND:
        return "Export job was not found.";
      default:
        return "Export generation failed.";
    }
  }

  return "Export generation failed.";
}

async function resolveScope(
  ctx: QueryCtx,
  job: ExportJob,
): Promise<ExportScope> {
  const memberCtx = await loadMemberContext(ctx, job.createdBy, job.clinicId);
  if (!memberCtx) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  switch (job.entityType) {
    case "expenses":
      if (!hasPermissionValue(memberCtx.permissions, PERMISSIONS.EXPENSES_READ)) {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      break;
    case "invoices":
      if (invoiceScopeFor(memberCtx) === "none") {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      break;
    case "payments":
      if (!hasPermissionValue(memberCtx.permissions, PERMISSIONS.PAYMENTS_READ)) {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      break;
    default:
      throw new AppError(ERROR_CODES.INTERNAL);
  }

  return {
    clinicId: job.clinicId,
    memberCtx,
    job,
  };
}

function invoiceDentistName(
  detailed: InvoiceBundle["detailed"],
): string {
  return (
    detailed.visitDetails?.dentistName ?? detailed.visit?.dentistName ?? ""
  );
}

async function listInvoiceBundles(
  ctx: QueryCtx,
  scope: ExportScope,
  options?: { restrictToOwnDentist?: boolean },
): Promise<InvoiceBundle[]> {
  const invoices = await ctx.db
    .query("invoices")
    .withIndex("by_clinic", (q) => q.eq("clinicId", scope.clinicId))
    .collect();
  const cutoff = buildCalendarCutoff(scope.job.duration, scope.job.createdAt);
  const shouldRestrictToOwnDentist =
    options?.restrictToOwnDentist === true &&
    invoiceScopeFor(scope.memberCtx) === "own" &&
    scope.memberCtx.dentistId !== null;

  const rawInvoices = invoices.filter((invoice: Doc<"invoices">) => {
    if (invoice.deletedAt !== undefined) {
      return false;
    }
    if (
      shouldRestrictToOwnDentist &&
      invoice.dentistId !== scope.memberCtx.dentistId
    ) {
      return false;
    }

    const sourceDate = invoice.issuedAt ?? invoice.createdAt;
    return cutoff === null || sourceDate >= cutoff;
  });

  const rawPayments = await Promise.all(
    rawInvoices.map((invoice) =>
      ctx.db
        .query("payments")
        .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
        .collect(),
    ),
  );
  const invoiceVisits = await Promise.all(
    rawInvoices.map(async (invoice) => {
      if (invoice.treatmentPlanId) {
        return await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId);
      }

      if (!invoice.visitId) {
        return [];
      }

      const visit = await ctx.db.get(invoice.visitId);

      return visit && visit.deletedAt === undefined ? [visit] : [];
    }),
  );
  const detailedInvoices = await Promise.all(
    rawInvoices.map((invoice) => buildInvoiceReadModel(ctx, invoice)),
  );
  const branchIds = Array.from(
    new Set(
      invoiceVisits.flatMap((visits) => visits.map((visit) => visit.branchId)),
    ),
  );
  const branches = await Promise.all(
    branchIds.map((branchId) => ctx.db.get(branchId)),
  );
  const branchNameById = new Map(
    branches.filter(isDefined).map((branch) => [branch._id, branch.name]),
  );

  return rawInvoices.map((_, index) => {
    const detailed = detailedInvoices[index]!;
    const visits = invoiceVisits[index]!;
    const invoiceBranchIds = Array.from(
      new Set(visits.map((visit) => visit.branchId)),
    );
    const branchNames = Array.from(
      new Set(
        invoiceBranchIds
          .map((branchId) => branchNameById.get(branchId) ?? null)
          .filter((name): name is string => !!name),
      ),
    );

    return {
      detailed,
      branchIds: invoiceBranchIds,
      branchNames,
      rawPayments: rawPayments[index]!,
    };
  });
}

async function buildExpensesDataset(
  ctx: QueryCtx,
  scope: ExportScope,
): Promise<ExportDataset> {
  const expenses = await ctx.db
    .query("expenses")
    .withIndex("by_clinic", (q) => q.eq("clinicId", scope.clinicId))
    .collect();
  const cutoff = buildCalendarCutoff(scope.job.duration, scope.job.createdAt);

  const visibleExpenses = expenses.filter((expense: Doc<"expenses">) => {
    if (expense.deletedAt !== undefined) {
      return false;
    }
    if (scope.job.branchId && expense.branchId !== scope.job.branchId) {
      return false;
    }

    return cutoff === null || expense.createdAt >= cutoff;
  });

  const detailedExpenses = await Promise.all(
    visibleExpenses.map((expense) => buildExpenseReadModel(ctx, expense)),
  );
  const rows = filterExportRows(
    visibleExpenses.flatMap((expense, index) => {
      const detailed = detailedExpenses[index]!;
      const items = detailed.items.length > 0 ? detailed.items : [null];

      return items.map((item) => ({
        expenseId: detailed.id,
        title: expense.title,
        category: detailed.category,
        branchName: detailed.branchName || "",
        totalAmount: Number(detailed.totalAmount),
        itemName: item?.stockItemName ?? "",
        quantity: item?.quantity ?? 0,
        unitPrice: item?.unitPrice ?? 0,
        itemTotal: item?.totalPrice ?? 0,
        notes: detailed.notes ?? "",
        createdAt: detailed.createdAt,
        updatedAt: detailed.updatedAt,
      }));
    }),
    scope.job,
  );

  return {
    columns: [
      { key: "expenseId", header: "Expense ID" },
      { key: "title", header: "Title" },
      { key: "category", header: "Category" },
      { key: "branchName", header: "Branch" },
      { key: "totalAmount", header: "Expense Total" },
      { key: "itemName", header: "Item" },
      { key: "quantity", header: "Quantity" },
      { key: "unitPrice", header: "Unit Price" },
      { key: "itemTotal", header: "Item Total" },
      { key: "notes", header: "Notes" },
      { key: "createdAt", header: "Created At" },
      { key: "updatedAt", header: "Updated At" },
    ],
    rows,
    fileName: buildFileName(scope.job),
  };
}

async function buildInvoicesDataset(
  ctx: QueryCtx,
  scope: ExportScope,
): Promise<ExportDataset> {
  const bundles = await listInvoiceBundles(ctx, scope, {
    restrictToOwnDentist: true,
  });

  const rows = filterExportRows(
    bundles
      .filter(
        (bundle) =>
          !scope.job.branchId || bundle.branchIds.includes(scope.job.branchId),
      )
      .map((bundle) => ({
        invoiceId: bundle.detailed.id,
        invoiceNumber: formatInvoiceDisplayId(bundle.detailed.invoiceNumber),
        title: bundle.detailed.title,
        status: bundle.detailed.status,
        patientName: bundle.detailed.patient?.fullName ?? "",
        address:
          bundle.detailed.billingPatient?.address ??
          bundle.detailed.patient?.address ??
          "",
        dentistName: invoiceDentistName(bundle.detailed),
        branches: bundle.branchNames.join(", "),
        totalAmount: Number(bundle.detailed.totalAmount),
        paidAmount: Number(bundle.detailed.paidAmount),
        balance: Number(bundle.detailed.balance),
        paymentsCount: bundle.detailed.payments?.length ?? 0,
        createdAt: bundle.detailed.createdAt,
        updatedAt: bundle.detailed.updatedAt,
      })),
    scope.job,
  );

  return {
    columns: [
      { key: "invoiceId", header: "Invoice ID" },
      { key: "invoiceNumber", header: "Invoice Number" },
      { key: "title", header: "Title" },
      { key: "status", header: "Status" },
      { key: "patientName", header: "Patient" },
      { key: "address", header: "Address" },
      { key: "dentistName", header: "Dentist" },
      { key: "branches", header: "Branches" },
      { key: "totalAmount", header: "Total Amount" },
      { key: "paidAmount", header: "Paid Amount" },
      { key: "balance", header: "Balance" },
      { key: "paymentsCount", header: "Payments Count" },
      { key: "createdAt", header: "Created At" },
      { key: "updatedAt", header: "Updated At" },
    ],
    rows,
    fileName: buildFileName(scope.job),
  };
}

async function buildPaymentsDataset(
  ctx: QueryCtx,
  scope: ExportScope,
): Promise<ExportDataset> {
  const bundles = await listInvoiceBundles(ctx, scope, {
    restrictToOwnDentist:
      invoiceScopeFor(scope.memberCtx) === "own" &&
      scope.memberCtx.dentistId !== null,
  });
  const cutoff = buildCalendarCutoff(scope.job.duration, scope.job.createdAt);

  const rows = filterExportRows(
    bundles
      .filter(
        (bundle) =>
          !scope.job.branchId || bundle.branchIds.includes(scope.job.branchId),
      )
      .flatMap((bundle) => {
        const rawPaymentById = new Map(
          bundle.rawPayments.map((payment) => [payment._id, payment]),
        );
        const dentistName = invoiceDentistName(bundle.detailed);
        const branchNames = bundle.branchNames.join(", ");

        return (bundle.detailed.payments ?? []).map((payment) => {
          const rawPayment = rawPaymentById.get(payment.id as Id<"payments">);

          return {
            paymentId: payment.id,
            paymentNumber: payment.paymentNumber,
            invoiceNumber: formatInvoiceDisplayId(bundle.detailed.invoiceNumber),
            patientName: bundle.detailed.patient?.fullName ?? "",
            payerName: rawPayment?.paidByPatientNameSnapshot ?? "",
            dentistName,
            branches: branchNames,
            amount: Number(payment.amount),
            paymentMethod: payment.paymentMethod,
            sourceType: payment.sourceType,
            receivedAt: payment.receivedAt,
            notes: payment.notes ?? "",
            createdAt: payment.createdAt,
          };
        });
      })
      .filter((row) => !cutoff || Date.parse(row.receivedAt) >= cutoff),
    scope.job,
  );

  return {
    columns: [
      { key: "paymentId", header: "Payment ID" },
      { key: "paymentNumber", header: "Payment Number" },
      { key: "invoiceNumber", header: "Invoice Number" },
      { key: "patientName", header: "Patient" },
      { key: "payerName", header: "Paid By" },
      { key: "dentistName", header: "Dentist" },
      { key: "branches", header: "Branches" },
      { key: "amount", header: "Amount" },
      { key: "paymentMethod", header: "Method" },
      { key: "sourceType", header: "Source Type" },
      { key: "receivedAt", header: "Received At" },
      { key: "notes", header: "Notes" },
      { key: "createdAt", header: "Created At" },
    ],
    rows,
    fileName: buildFileName(scope.job),
  };
}

export async function buildExportJobDataset(
  ctx: QueryCtx,
  job: ExportJob,
): Promise<ExportDataset> {
  const scope = await resolveScope(ctx, job);

  switch (job.entityType) {
    case "expenses":
      return await buildExpensesDataset(ctx, scope);
    case "invoices":
      return await buildInvoicesDataset(ctx, scope);
    case "payments":
      return await buildPaymentsDataset(ctx, scope);
    default:
      throw new AppError(ERROR_CODES.INTERNAL);
  }
}
