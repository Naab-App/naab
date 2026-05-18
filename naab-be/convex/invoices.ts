import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { clinicMutation, clinicQuery, type ClinicQueryCtx } from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import type { BackendFilterNode, BackendFilterRule } from "./lib/listing";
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
} from "./lib/listing";
import { formatInvoiceDisplayId } from "./lib/invoiceDisplay";
import { PERMISSIONS } from "./lib/rbac/constants";
import { sortOrderValidator as listSortOrderValidator } from "./lib/validators";
import { requireDentistScopedAccess } from "./model/authz/owned";
import { invoiceScopeFor } from "./model/authz/dentist";
import { requireInvoice, requirePatient } from "./model/clinical/records";
import {
  ensureInvoice,
  resolveInvoiceOwnership,
  softDeleteInvoice,
} from "./model/billing/invoices";
import { refreshInvoiceSearchText } from "./model/billing/invoiceSearch";
import { applyLifoRefund } from "./model/billing/refunds";
import { recomputeInvoice, recomputePatient } from "./model/billing/recompute";
import {
  buildInvoiceListRowModel,
  buildInvoiceReadModel,
  mapLegacyInvoiceStatus,
} from "./model/readModels";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";

type InvoiceReadModel = Awaited<ReturnType<typeof buildInvoiceReadModel>>;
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

interface InvoiceListResponse {
  data: InvoiceListRowModel[];
  meta: ListMeta;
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

async function listVisibleInvoices(
  ctx: ClinicQueryCtx,
  options?: { search?: string; patientId?: Id<"patients"> },
) {
  const scope = invoiceScopeFor(ctx);
  if (scope === "none") {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
  const searchTerm = normalizeSearchTerm(options?.search);

  if (searchTerm) {
    if (scope === "all") {
      const invoices = options?.patientId
        ? await ctx.db
            .query("invoices")
            .withSearchIndex("search_text", (q) =>
              q
                .search("searchText", searchTerm)
                .eq("clinicId", ctx.clinicId)
                .eq("deletedAt", undefined)
                .eq("patientId", options.patientId!),
            )
            .collect()
        : await ctx.db
            .query("invoices")
            .withSearchIndex("search_text", (q) =>
              q
                .search("searchText", searchTerm)
                .eq("clinicId", ctx.clinicId)
                .eq("deletedAt", undefined),
            )
            .collect();

      return invoices.filter((invoice) => invoice.deletedAt === undefined);
    }

    if (ctx.dentistId === null) {
      return [];
    }

    const invoices = options?.patientId
      ? await ctx.db
          .query("invoices")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", searchTerm)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined)
              .eq("dentistId", ctx.dentistId!)
              .eq("patientId", options.patientId!),
          )
          .collect()
      : await ctx.db
          .query("invoices")
          .withSearchIndex("search_text", (q) =>
            q
              .search("searchText", searchTerm)
              .eq("clinicId", ctx.clinicId)
              .eq("deletedAt", undefined)
              .eq("dentistId", ctx.dentistId!),
          )
          .collect();

    return invoices.filter((invoice) => invoice.deletedAt === undefined);
  }

  if (scope === "all") {
    if (options?.patientId) {
      const invoices = await ctx.db
        .query("invoices")
        .withIndex("by_patient", (q) => q.eq("patientId", options.patientId!))
        .collect();

      return invoices.filter(
        (invoice) =>
          invoice.clinicId === ctx.clinicId && invoice.deletedAt === undefined,
      );
    }

    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_clinic_created_at", (q) => q.eq("clinicId", ctx.clinicId))
      .order("desc")
      .collect();

    return invoices.filter((invoice) => invoice.deletedAt === undefined);
  }

  if (ctx.dentistId === null) {
    return [];
  }
  const dentistId = ctx.dentistId;

  const invoices = options?.patientId
    ? await ctx.db
        .query("invoices")
        .withIndex("by_patient", (q) => q.eq("patientId", options.patientId!))
        .collect()
    : await ctx.db
        .query("invoices")
        .withIndex("by_dentist", (q) => q.eq("dentistId", dentistId))
        .collect();

  return invoices.filter(
    (invoice) =>
      invoice.clinicId === ctx.clinicId &&
      invoice.deletedAt === undefined &&
      invoice.dentistId === dentistId,
  );
}

async function getReadableInvoice(
  ctx: ClinicQueryCtx,
  invoiceId: Doc<"invoices">["_id"],
) {
  const invoice = await requireInvoice(ctx, ctx.clinicId, invoiceId);
  requireDentistScopedAccess(
    ctx,
    invoice.dentistId,
    PERMISSIONS.MY_INVOICES_READ,
    PERMISSIONS.OTHER_INVOICES_READ,
  );

  return invoice;
}

function matchesInvoiceSearch(
  invoice: InvoiceListRowModel,
  search: string | undefined,
): boolean {
  const needle = normalizeSearchTerm(search);
  if (needle === null) {
    return true;
  }

  const rawInvoiceNumber = String(invoice.invoiceNumber);

  return searchTextIncludes(
    [
      rawInvoiceNumber,
      formatInvoiceDisplayId(rawInvoiceNumber),
      invoice.title,
      invoice.patient?.fullName ?? "",
      invoice.branchName ?? "",
      invoice.billingPatient?.address ?? "",
      invoice.dentistName ?? "",
      invoice.visitDetails?.dentistName ?? "",
    ].join(" "),
    needle,
  );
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
      case "title":
      case "patientName":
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
    case "patientName":
    case "address":
    case "branchName":
    case "dentistName":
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
  if (!sortBy) {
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
    case "createdAt":
    default:
      return sortOrder === "asc"
        ? left.createdAt.localeCompare(right.createdAt)
        : right.createdAt.localeCompare(left.createdAt);
  }
}

export const list = clinicQuery({
  args: {},
  handler: (ctx) => listVisibleInvoices(ctx),
});

export const get = clinicQuery({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: (ctx, args) => getReadableInvoice(ctx, args.invoiceId),
});

export const listDetailed = clinicQuery({
  args: {},
  handler: async (ctx) => {
    const invoices = await listVisibleInvoices(ctx);

    return await Promise.all(
      invoices.map((invoice) => buildInvoiceReadModel(ctx, invoice)),
    );
  },
});

export const listDetailedPage = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    patientId: v.optional(v.id("patients")),
    status: v.optional(listStatusValidator),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
    sortBy: v.optional(listSortByValidator),
    sortOrder: v.optional(listSortOrderValidator),
  },
  handler: async (ctx, args): Promise<InvoiceListResponse> => {
    const page = clampPage(args.page);
    const limit =
      args.limit === undefined && args.page === undefined
        ? Number.MAX_SAFE_INTEGER
        : clampLimit(args.limit, 10);
    const sortOrder = args.sortOrder ?? "desc";
    const filterNode = parseFilterNode(args.filter);
    const sortBy = args.sortBy;

    const useFastPath =
      normalizeSearchTerm(args.search) === null &&
      canUseRawInvoiceFilterNode(filterNode) &&
      sortBy !== "patientName" &&
      sortBy !== "address" &&
      sortBy !== "branchName" &&
      sortBy !== "dentistName";

    if (useFastPath) {
      let invoices = await listVisibleInvoices(ctx, {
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
      const metaLimit =
        limit === Number.MAX_SAFE_INTEGER
          ? Math.max(filtered.length, 1)
          : limit;

      return {
        data,
        meta: buildMeta(filtered.length, page, metaLimit),
      };
    }

    const searchTerm = normalizeSearchTerm(args.search);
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
        (searchTerm !== null || matchesInvoiceSearch(invoice, args.search)) &&
        matchesFilterNode(invoice, filterNode, matchesInvoiceRule),
    );
    const sorted = [...filtered].sort((left, right) =>
      compareInvoices(left, right, args.sortBy, sortOrder),
    );
    const offset = (page - 1) * limit;
    const data =
      limit === Number.MAX_SAFE_INTEGER
        ? sorted
        : sorted.slice(offset, offset + limit);
    const metaLimit =
      limit === Number.MAX_SAFE_INTEGER ? Math.max(sorted.length, 1) : limit;

    return {
      data,
      meta: buildMeta(filtered.length, page, metaLimit),
    };
  },
});

export const getDetailed = clinicQuery({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: async (ctx, args) => {
    const invoice = await getReadableInvoice(ctx, args.invoiceId);

    return await buildInvoiceReadModel(ctx, invoice);
  },
});

export const updateBillingPatient = clinicMutation({
  args: {
    invoiceId: v.id("invoices"),
    billingPatientId: v.union(v.id("patients"), v.null()),
  },
  handler: async (ctx, args) => {
    const invoice = await requireInvoice(ctx, ctx.clinicId, args.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_UPDATE,
      PERMISSIONS.OTHER_INVOICES_UPDATE,
    );

    let nextBillingPatientId: Doc<"patients">["_id"] | undefined;

    if (args.billingPatientId !== null) {
      const [invoicePatient, requestedBillingPatient] = await Promise.all([
        requirePatient(ctx, ctx.clinicId, invoice.patientId),
        requirePatient(ctx, ctx.clinicId, args.billingPatientId),
      ]);

      if (requestedBillingPatient._id === invoice.patientId) {
        nextBillingPatientId = requestedBillingPatient._id;
      } else {
        const family = invoicePatient.familyId
          ? await ctx.db.get(invoicePatient.familyId)
          : null;

        if (
          !family ||
          family.deletedAt !== undefined ||
          family.headPatientId !== requestedBillingPatient._id
        ) {
          throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
        }
        nextBillingPatientId = requestedBillingPatient._id;
      }
    }

    await ctx.db.patch(invoice._id, {
      billingPatientId: nextBillingPatientId,
      updatedAt: Date.now(),
    });
    await refreshInvoiceSearchText(ctx, invoice._id);

    const updated = await requireInvoice(ctx, ctx.clinicId, invoice._id);

    return await buildInvoiceReadModel(ctx, updated);
  },
});

export const create = clinicMutation({
  args: {
    visitId: v.optional(v.id("visits")),
    treatmentPlanId: v.optional(v.id("treatmentPlans")),
  },
  handler: async (ctx, args) => {
    const ownership = await resolveInvoiceOwnership(
      ctx,
      ctx.clinicId,
      args.visitId,
      args.treatmentPlanId,
    );
    requireDentistScopedAccess(
      ctx,
      ownership.dentistId,
      PERMISSIONS.MY_INVOICES_CREATE,
      PERMISSIONS.OTHER_INVOICES_CREATE,
    );

    const invoiceId = await ensureInvoice(ctx, ctx.clinicId, args, ownership);
    await recomputeInvoice(ctx, ctx.clinicId, invoiceId, ctx.userId);
    const invoice = await requireInvoice(ctx, ctx.clinicId, invoiceId);

    return {
      invoiceId,
      invoice: await buildInvoiceReadModel(ctx, invoice),
    };
  },
});

export const remove = clinicMutation({
  args: {
    invoiceId: v.id("invoices"),
    transferPaidAmountToBalance: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const invoice = await requireInvoice(ctx, ctx.clinicId, args.invoiceId);
    requireDentistScopedAccess(
      ctx,
      invoice.dentistId,
      PERMISSIONS.MY_INVOICES_DELETE,
      PERMISSIONS.OTHER_INVOICES_DELETE,
    );

    if (invoice.paidAmount > 0 && args.transferPaidAmountToBalance === true) {
      await applyLifoRefund(
        ctx,
        ctx.clinicId,
        invoice._id,
        invoice.paidAmount,
        "invoice_deleted",
        "invoice",
        ctx.userId,
      );
    } else if (invoice.paidAmount > 0) {
      const payments = await ctx.db
        .query("payments")
        .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
        .collect();

      await Promise.all(
        payments
          .filter((payment) => payment.effectiveAmount > 0)
          .map((payment) =>
            ctx.db.patch(payment._id, {
              effectiveAmount: 0,
            }),
          ),
      );
    }

    await softDeleteInvoice(ctx, invoice._id);
    await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
    await recomputePatient(ctx, ctx.clinicId, invoice.patientId);
    return { invoiceId: invoice._id };
  },
});
