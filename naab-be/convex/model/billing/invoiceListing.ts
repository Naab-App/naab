import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { ClinicQueryCtx } from "../../functions";
import { AppError, ERROR_CODES } from "../../lib/errors";
import type { BackendFilterNode, BackendFilterRule } from "../../lib/listing";
import {
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  parseFilterNode,
  type ListMeta,
  type SortOrder,
} from "../../lib/listing";
import { PERMISSIONS } from "../../lib/rbac/constants";
import { sortOrderValidator } from "../../lib/validators";
import { invoiceScopeFor } from "../authz/dentist";
import { requireDentistScopedReadAccess } from "../authz/owned";
import { requireInvoice } from "../clinical/records";
import {
  buildInvoiceListRowModel,
  buildInvoiceReadModel,
  mapLegacyInvoiceStatus,
} from "../readModels";
import { normalizeSearchTerm } from "../searchText";

type InvoiceListRowModel = Awaited<ReturnType<typeof buildInvoiceListRowModel>>;
type InvoiceSortBy =
  | "createdAt"
  | "invoiceNumber"
  | "totalAmount"
  | "balance"
  | "status"
  | "patientName"
  | "address"
  | "branchName"
  | "dentistName";

interface InvoiceDetailedPageArgs {
  page?: number;
  limit?: number;
  patientId?: Id<"patients">;
  status?: "pending" | "partial" | "paid";
  search?: string;
  filter?: string;
  sortBy?: InvoiceSortBy;
  sortOrder?: SortOrder;
}

const listStatusValidator = v.union(
  v.literal("pending"),
  v.literal("partial"),
  v.literal("paid"),
);

const listSortByValidator = v.union(
  v.literal("createdAt"),
  v.literal("invoiceNumber"),
  v.literal("totalAmount"),
  v.literal("balance"),
  v.literal("status"),
  v.literal("patientName"),
  v.literal("address"),
  v.literal("branchName"),
  v.literal("dentistName"),
);

export const invoiceDetailedPageArgs = {
  page: v.optional(v.number()),
  limit: v.optional(v.number()),
  patientId: v.optional(v.id("patients")),
  status: v.optional(listStatusValidator),
  search: v.optional(v.string()),
  filter: v.optional(v.string()),
  sortBy: v.optional(listSortByValidator),
  sortOrder: v.optional(sortOrderValidator),
};

function activeClinicInvoice(
  invoice: Doc<"invoices">,
  clinicId: Id<"clinics">,
  dentistId: Id<"dentists"> | null,
) {
  if (invoice.clinicId !== clinicId || invoice.deletedAt !== undefined) {
    return false;
  }

  return dentistId === null || invoice.dentistId === dentistId;
}

async function searchVisibleInvoices(
  ctx: ClinicQueryCtx,
  searchTerm: string,
  dentistId: Id<"dentists"> | null,
  patientId?: Id<"patients">,
) {
  return ctx.db
    .query("invoices")
    .withSearchIndex("search_text", (q) => {
      let query = q
        .search("searchText", searchTerm)
        .eq("clinicId", ctx.clinicId)
        .eq("deletedAt", undefined);
      if (dentistId !== null) {
        query = query.eq("dentistId", dentistId);
      }
      if (patientId !== undefined) {
        query = query.eq("patientId", patientId);
      }

      return query;
    })
    .collect();
}

async function listVisibleInvoices(
  ctx: ClinicQueryCtx,
  options?: { search?: string; patientId?: Id<"patients"> },
) {
  const scope = invoiceScopeFor(ctx);
  if (scope === "none") {
    return [];
  }

  const dentistId = scope === "own" ? ctx.dentistId : null;
  if (dentistId === null && scope === "own") {
    return [];
  }

  const searchTerm = normalizeSearchTerm(options?.search);
  if (searchTerm) {
    return searchVisibleInvoices(
      ctx,
      searchTerm,
      dentistId,
      options?.patientId,
    );
  }

  if (options?.patientId) {
    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_patient", (q) => q.eq("patientId", options.patientId!))
      .collect();

    return invoices.filter((invoice) =>
      activeClinicInvoice(invoice, ctx.clinicId, dentistId),
    );
  }

  if (dentistId === null) {
    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_clinic_created_at", (q) => q.eq("clinicId", ctx.clinicId))
      .order("desc")
      .collect();

    return invoices.filter((invoice) => invoice.deletedAt === undefined);
  }

  return (
    await ctx.db
      .query("invoices")
      .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
      .collect()
  ).filter((invoice) => activeClinicInvoice(invoice, ctx.clinicId, dentistId));
}

export async function getReadableInvoice(
  ctx: ClinicQueryCtx,
  invoiceId: Id<"invoices">,
) {
  const invoice = await requireInvoice(ctx, ctx.clinicId, invoiceId);
  requireDentistScopedReadAccess(
    ctx,
    invoice.dentistId,
    PERMISSIONS.MY_INVOICES_READ,
    PERMISSIONS.OTHER_INVOICES_READ,
    ERROR_CODES.INVOICE_NOT_FOUND,
  );

  return invoice;
}

function listPageLimit(page: number | undefined, limit: number | undefined) {
  return page === undefined && limit === undefined
    ? Number.MAX_SAFE_INTEGER
    : clampLimit(limit, 10);
}

function canUseRawInvoiceFilterNode(node: BackendFilterNode | null): boolean {
  if (node === null) {
    return true;
  }
  if (node.kind === "rule") {
    switch (node.field) {
      case "invoiceNumber":
      case "status":
      case "totalAmount":
      case "balance":
        return true;
      default:
        return false;
    }
  }

  return node.children.every((child) => canUseRawInvoiceFilterNode(child));
}

function matchesRawInvoiceRule(
  invoice: Doc<"invoices">,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "invoiceNumber":
      return matchesStringRule(
        String(invoice.invoiceNumber),
        rule.operator,
        rule.value,
      );
    case "status":
      return matchesStringRule(
        mapLegacyInvoiceStatus(invoice) ?? "pending",
        rule.operator,
        rule.value,
      );
    case "totalAmount":
      return matchesNumberRule(invoice.totalAmount, rule.operator, rule.value);
    case "balance": {
      const balance = invoice.totalAmount - invoice.paidAmount;
      return matchesNumberRule(balance, rule.operator, rule.value);
    }
    default:
      return true;
  }
}

function compareRawInvoices(
  left: Doc<"invoices">,
  right: Doc<"invoices">,
  sortBy: InvoiceSortBy | undefined,
  sortOrder: SortOrder,
): number {
  if (!sortBy || sortBy === "createdAt") {
    const diff = left.createdAt - right.createdAt;
    return sortOrder === "asc" ? diff : -diff;
  }

  switch (sortBy) {
    case "invoiceNumber":
      return compareStrings(
        String(left.invoiceNumber),
        String(right.invoiceNumber),
        sortOrder,
      );
    case "totalAmount": {
      const diff = left.totalAmount - right.totalAmount;
      return sortOrder === "asc" ? diff : -diff;
    }
    case "balance": {
      const diff =
        left.totalAmount -
        left.paidAmount -
        (right.totalAmount - right.paidAmount);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "status":
      return compareStrings(
        mapLegacyInvoiceStatus(left) ?? "pending",
        mapLegacyInvoiceStatus(right) ?? "pending",
        sortOrder,
      );
    default: {
      const diff = left.createdAt - right.createdAt;
      return sortOrder === "asc" ? diff : -diff;
    }
  }
}

function matchesInvoiceRule(
  invoice: InvoiceListRowModel,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "invoiceNumber":
      return matchesStringRule(
        invoice.invoiceNumber,
        rule.operator,
        rule.value,
      );
    case "title":
      return matchesStringRule(invoice.title, rule.operator, rule.value);
    case "status":
      return matchesStringRule(invoice.status, rule.operator, rule.value);
    case "totalAmount":
      return matchesNumberRule(
        Number(invoice.totalAmount),
        rule.operator,
        rule.value,
      );
    case "balance":
      return matchesNumberRule(
        Number(invoice.balance),
        rule.operator,
        rule.value,
      );
    case "patientName":
      return matchesStringRule(
        invoice.patient?.fullName ?? null,
        rule.operator,
        rule.value,
      );
    default:
      return true;
  }
}

function compareInvoices(
  left: InvoiceListRowModel,
  right: InvoiceListRowModel,
  sortBy: InvoiceSortBy | undefined,
  sortOrder: SortOrder,
): number {
  if (!sortBy || sortBy === "createdAt") {
    return sortOrder === "asc"
      ? left.createdAt.localeCompare(right.createdAt)
      : right.createdAt.localeCompare(left.createdAt);
  }

  switch (sortBy) {
    case "invoiceNumber":
      return compareStrings(left.invoiceNumber, right.invoiceNumber, sortOrder);
    case "totalAmount": {
      const diff = Number(left.totalAmount) - Number(right.totalAmount);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "balance": {
      const diff = Number(left.balance) - Number(right.balance);
      return sortOrder === "asc" ? diff : -diff;
    }
    case "status":
      return compareStrings(left.status, right.status, sortOrder);
    case "patientName":
      return compareStrings(
        left.patient?.fullName ?? "",
        right.patient?.fullName ?? "",
        sortOrder,
      );
    case "address":
    case "branchName":
      return compareStrings(
        left.branchName ?? "",
        right.branchName ?? "",
        sortOrder,
      );
    case "dentistName":
      return compareStrings(
        left.dentistName ?? left.visitDetails?.dentistName ?? "",
        right.dentistName ?? right.visitDetails?.dentistName ?? "",
        sortOrder,
      );
  }
}

const JOIN_SORT_FIELDS: InvoiceSortBy[] = [
  "patientName",
  "address",
  "branchName",
  "dentistName",
];

export async function buildInvoiceDetailedPage(
  ctx: ClinicQueryCtx,
  args: InvoiceDetailedPageArgs,
): Promise<{ data: InvoiceListRowModel[]; meta: ListMeta }> {
  const page = clampPage(args.page);
  const limit = listPageLimit(args.page, args.limit);
  const sortOrder = args.sortOrder ?? "desc";
  const filterNode = parseFilterNode(args.filter);
  const sortBy = args.sortBy;
  const useFastPath =
    normalizeSearchTerm(args.search) === null &&
    canUseRawInvoiceFilterNode(filterNode) &&
    (sortBy === undefined || !JOIN_SORT_FIELDS.includes(sortBy));

  if (useFastPath) {
    const invoices = await listVisibleInvoices(ctx, {
      patientId: args.patientId,
    });
    const filtered = invoices.filter(
      (invoice) =>
        (args.status === undefined ||
          (mapLegacyInvoiceStatus(invoice) ?? "pending") === args.status) &&
        matchesFilterNode(invoice, filterNode, matchesRawInvoiceRule),
    );
    const sorted = [...filtered].sort((left, right) =>
      compareRawInvoices(left, right, sortBy, sortOrder),
    );
    const offset = (page - 1) * limit;
    const pageDocs =
      limit === Number.MAX_SAFE_INTEGER
        ? sorted
        : sorted.slice(offset, offset + limit);
    const data = await Promise.all(
      pageDocs.map((invoice) => buildInvoiceListRowModel(ctx, invoice)),
    );

    return {
      data,
      meta: buildMeta(
        filtered.length,
        page,
        limit === Number.MAX_SAFE_INTEGER
          ? Math.max(filtered.length, 1)
          : limit,
      ),
    };
  }

  const scopedInvoices = await listVisibleInvoices(ctx, {
    search: args.search,
    patientId: args.patientId,
  });
  const detailedInvoices = await Promise.all(
    scopedInvoices.map((invoice) => buildInvoiceListRowModel(ctx, invoice)),
  );
  const filtered = detailedInvoices.filter(
    (invoice) =>
      (args.status === undefined || invoice.status === args.status) &&
      matchesFilterNode(invoice, filterNode, matchesInvoiceRule),
  );
  const sorted = [...filtered].sort((left, right) =>
    compareInvoices(left, right, sortBy, sortOrder),
  );
  const offset = (page - 1) * limit;
  const data =
    limit === Number.MAX_SAFE_INTEGER
      ? sorted
      : sorted.slice(offset, offset + limit);

  return {
    data,
    meta: buildMeta(
      filtered.length,
      page,
      limit === Number.MAX_SAFE_INTEGER ? Math.max(sorted.length, 1) : limit,
    ),
  };
}

export async function getInvoiceReadModel(
  ctx: ClinicQueryCtx,
  invoiceId: Id<"invoices">,
) {
  const invoice = await getReadableInvoice(ctx, invoiceId);

  return buildInvoiceReadModel(ctx, invoice);
}
