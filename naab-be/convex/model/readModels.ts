import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import {
  getInvoiceByTreatmentPlan,
  getInvoiceByVisit,
} from "./billing/invoices";
import { getEffectiveBillingPatientId } from "./billing/invoicePayer";
import { getBranchPublicId } from "./branches";
import {
  getDentitionForVisit,
  normalizeToothNumbers,
  normalizeTreatmentScope,
} from "../lib/clinical";
import {
  getTreatmentPlanSortCreatedAt,
  listLiveVisitsForPlan,
  patientName as formatPatientName,
} from "./clinical/common";
import {
  mapLegacyInvoiceStatus,
  mapPaymentMethodToApi,
} from "@naab/shared/billing";
import { formatUserDisplayName } from "./users";

type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;

export function toIsoTimestamp(
  value: number | null | undefined,
): string | null {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return null;
  }

  return new Date(value).toISOString();
}

function toRequiredIsoTimestamp(value: number): string {
  return new Date(value).toISOString();
}

function isLiveDoc<T extends { deletedAt?: number }>(doc: T | null): doc is T {
  return doc !== null && doc.deletedAt === undefined;
}

function hasPatientArrived(
  visit: Pick<Doc<"visits">, "patientArrived" | "patientArrivedAt">,
): boolean {
  if (visit.patientArrived !== undefined) {
    return visit.patientArrived;
  }

  return typeof visit.patientArrivedAt === "number";
}

export function mapVisitStatus(
  visit: Pick<Doc<"visits">, "status" | "scheduledAt">,
): "draft" | "scheduled" | "completed" | "cancelled" | "no_show" {
  if (visit.status === "scheduled" && visit.scheduledAt === undefined) {
    return "draft";
  }

  return visit.status;
}

export function isVisitInvoiceBillable(
  visit: Pick<Doc<"visits">, "status" | "scheduledAt">,
): boolean {
  const status = mapVisitStatus(visit);
  return status === "scheduled" || status === "completed";
}

export { mapLegacyInvoiceStatus };

async function getDentistSnapshot(
  ctx: ReadCtx,
  dentistId: Doc<"dentists">["_id"],
): Promise<{
  id: string;
  name: string | null;
  commissionRate: number | null;
  isArchived: boolean;
}> {
  const dentist = await ctx.db.get(dentistId);
  if (!dentist) {
    return {
      id: dentistId,
      name: null,
      commissionRate: null,
      isArchived: false,
    };
  }

  const member = await ctx.db.get(dentist.memberId);
  const user = member ? await ctx.db.get(member.userId) : null;

  return {
    id: dentist._id,
    name: formatUserDisplayName(user),
    commissionRate: dentist.commissionRate,
    isArchived: dentist.deletedAt !== undefined,
  };
}

function toPatientSummary(
  patientId: Doc<"patients">["_id"],
  patient: Doc<"patients"> | null,
): {
  id: string;
  fullName: string;
  address: string | null;
  availableBalance: number;
} {
  return {
    id: patientId,
    fullName: patient?.fullName ?? "",
    address: patient?.address ?? null,
    availableBalance: Math.max(patient?.balance ?? 0, 0),
  };
}

async function getFamilyHeadPatientSummary(
  ctx: ReadCtx,
  patient: Doc<"patients"> | null,
) {
  if (!patient?.familyId) {
    return null;
  }

  const family = await ctx.db.get(patient.familyId);
  if (!family || family.deletedAt !== undefined || !family.headPatientId) {
    return null;
  }

  const headPatient = await ctx.db.get(family.headPatientId);
  if (
    !isLiveDoc(headPatient) ||
    headPatient.clinicId !== patient.clinicId ||
    headPatient.familyId !== family._id
  ) {
    return null;
  }

  return toPatientSummary(headPatient._id, headPatient);
}

async function listVisitToothTreatments(
  ctx: ReadCtx,
  visitId: Doc<"visits">["_id"],
) {
  const lines = await ctx.db
    .query("visitToothTreatments")
    .withIndex("by_visit", (q) => q.eq("visitId", visitId))
    .collect();

  const treatments = await Promise.all(
    lines.map((line) => ctx.db.get(line.treatmentId)),
  );
  const treatmentById = new Map(
    treatments.filter(isLiveDoc).map((treatment) => [treatment._id, treatment]),
  );

  return lines.map((line) => {
    const treatment = treatmentById.get(line.treatmentId);

    return {
      id: line._id,
      visitId: line.visitId,
      toothNumber: line.toothNumber,
      toothNumbers: normalizeToothNumbers(line.toothNumber, line.toothNumbers),
      scope: normalizeTreatmentScope(line.scope ?? treatment?.scope),
      treatmentId: line.treatmentId,
      treatmentName: treatment?.name ?? "",
      treatmentColor: treatment?.color ?? "#000000",
      treatmentCode: treatment?.code ?? null,
      catalogPrice: line.catalogPrice,
      priceOverride: line.priceOverride ?? null,
      effectivePrice: line.effectivePrice,
      createdAt: toRequiredIsoTimestamp(line.createdAt),
      updatedAt: toRequiredIsoTimestamp(line.updatedAt),
    };
  });
}

type VisitToothTreatmentReadModel = Awaited<
  ReturnType<typeof listVisitToothTreatments>
>[number];

function mergeInvoiceToothNumberSets(
  left: readonly number[],
  right: readonly number[],
): number[] {
  return Array.from(new Set([...left, ...right])).sort((a, b) => a - b);
}

function groupInvoiceTreatmentRows(
  lines: VisitToothTreatmentReadModel[],
  dentistId: Doc<"dentists">["_id"],
) {
  const grouped = new Map<
    string,
    {
      id: string;
      treatmentName: string;
      toothNumber: number;
      toothNumbers: number[];
      scope: VisitToothTreatmentReadModel["scope"];
      effectivePrice: number;
      quantity: number;
      dentistId: Doc<"dentists">["_id"];
      placements: Array<{
        scope: VisitToothTreatmentReadModel["scope"];
        toothNumber: number;
        toothNumbers: number[];
      }>;
    }
  >();

  for (const line of lines) {
    const placement = {
      scope: line.scope,
      toothNumber: line.toothNumber,
      toothNumbers: line.toothNumbers,
    };
    const existing = grouped.get(line.treatmentId);
    if (existing) {
      existing.effectivePrice += line.effectivePrice;
      existing.quantity += 1;
      existing.placements.push(placement);
      existing.toothNumbers = mergeInvoiceToothNumberSets(
        existing.toothNumbers,
        line.toothNumbers,
      );
      continue;
    }

    grouped.set(line.treatmentId, {
      id: line.treatmentId,
      treatmentName: line.treatmentName,
      toothNumber: line.toothNumber,
      toothNumbers: [...line.toothNumbers],
      scope: line.scope,
      effectivePrice: line.effectivePrice,
      quantity: 1,
      dentistId,
      placements: [placement],
    });
  }

  return Array.from(grouped.values()).map((line) => ({
    ...line,
    effectivePrice: String(line.effectivePrice),
  }));
}

async function listVisitStockItems(
  ctx: ReadCtx,
  visitId: Doc<"visits">["_id"],
) {
  const lines = await ctx.db
    .query("visitStockItems")
    .withIndex("by_visit", (q) => q.eq("visitId", visitId))
    .collect();

  const stockItems = await Promise.all(
    lines.map((line) => ctx.db.get(line.stockItemId)),
  );
  const stockItemById = new Map(
    stockItems.filter(isLiveDoc).map((stockItem) => [stockItem._id, stockItem]),
  );

  return lines.map((line) => {
    const stockItem = stockItemById.get(line.stockItemId);

    return {
      id: line._id,
      visitId: line.visitId,
      stockItemId: line.stockItemId,
      stockItemName: stockItem?.name ?? "",
      stockItemImageUrl: null,
      quantity: line.quantity,
      createdAt: toRequiredIsoTimestamp(line.createdAt),
      updatedAt: toRequiredIsoTimestamp(line.updatedAt),
    };
  });
}

export async function buildVisitSummary(ctx: ReadCtx, visit: Doc<"visits">) {
  const [branch, dentist] = await Promise.all([
    ctx.db.get(visit.branchId),
    getDentistSnapshot(ctx, visit.dentistId),
  ]);

  return {
    id: visit._id,
    dentistId: visit.dentistId,
    branchId: branch ? getBranchPublicId(branch) : visit.branchId,
    branchName: branch?.name ?? null,
    title: visit.title ?? null,
    status: mapVisitStatus(visit),
    scheduledAt: toIsoTimestamp(visit.scheduledAt) ?? undefined,
    startTime: toIsoTimestamp(visit.scheduledAt),
    endTime: toIsoTimestamp(visit.endTime),
    totalPrice: String(visit.totalPrice),
    dentistName: dentist.name,
    isDentistArchived: dentist.isArchived,
    commissionRate: dentist.commissionRate,
    notes: visit.notes ?? null,
    createdAt: toRequiredIsoTimestamp(visit.createdAt),
    updatedAt: toRequiredIsoTimestamp(visit.updatedAt),
  };
}

function resolveInvoiceBranchName(
  visitSummaries: Array<Awaited<ReturnType<typeof buildVisitSummary>>>,
): string | null {
  const branchIds = new Set(
    visitSummaries.map((visit) => visit.branchId).filter(Boolean),
  );

  if (branchIds.size > 1) {
    return "Multiple";
  }

  return visitSummaries.find((visit) => visit.branchName)?.branchName ?? null;
}

type PaymentReadModel = Awaited<
  ReturnType<typeof buildPaymentReadModels>
>[number];
type VisitSummaryReadModel = Awaited<ReturnType<typeof buildVisitSummary>>;
type InvoiceTreatmentRow = ReturnType<typeof groupInvoiceTreatmentRows>[number];

async function listInvoiceLiveVisits(
  ctx: ReadCtx,
  invoice: Doc<"invoices">,
) {
  if (invoice.treatmentPlanId) {
    return await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId);
  }
  if (!invoice.visitId) {
    return [];
  }

  const visit = await ctx.db.get(invoice.visitId);
  return visit && visit.deletedAt === undefined ? [visit] : [];
}

function resolveInvoiceBranchNameFromBranches(
  branches: Array<Doc<"branches"> | null>,
): string | null {
  const liveBranches = branches.filter(isLiveDoc);
  const branchIds = new Set(liveBranches.map((branch) => branch._id));

  if (branchIds.size > 1) {
    return "Multiple";
  }

  return liveBranches[0]?.name ?? null;
}

export async function buildInvoiceListRowModel(
  ctx: ReadCtx,
  invoice: Doc<"invoices">,
) {
  const [patientDoc, plan, dentist] = await Promise.all([
    ctx.db.get(invoice.patientId),
    invoice.treatmentPlanId ? ctx.db.get(invoice.treatmentPlanId) : null,
    getDentistSnapshot(ctx, invoice.dentistId),
  ]);
  const patient = toPatientSummary(invoice.patientId, patientDoc);
  const familyHeadPatient = await getFamilyHeadPatientSummary(ctx, patientDoc);
  const effectiveBillingPatientId = getEffectiveBillingPatientId(invoice);
  let billingPatient: ReturnType<typeof toPatientSummary>;
  if (effectiveBillingPatientId === invoice.patientId) {
    billingPatient = patient;
  } else if (
    familyHeadPatient !== null &&
    effectiveBillingPatientId === familyHeadPatient.id
  ) {
    billingPatient = familyHeadPatient;
  } else {
    const payerDoc = await ctx.db.get(effectiveBillingPatientId);
    billingPatient = toPatientSummary(effectiveBillingPatientId, payerDoc);
  }

  const visits = await listInvoiceLiveVisits(ctx, invoice);
  const branches = await Promise.all(
    visits.map((visit) => ctx.db.get(visit.branchId)),
  );
  const primaryVisit = visits[0] ?? null;
  const primaryBranch = branches[0] ?? null;
  const branchName = resolveInvoiceBranchNameFromBranches(branches);
  const title =
    primaryVisit?.title ??
    plan?.title ??
    (invoice.treatmentPlanId ? "Treatment plan invoice" : "Visit invoice");
  const totalAmount = invoice.totalAmount;
  const paidAmount = invoice.paidAmount;
  const balance = Math.max(0, totalAmount - paidAmount);
  const primaryVisitSummary =
    primaryVisit && primaryBranch
      ? {
          id: primaryVisit._id,
          title: primaryVisit.title ?? null,
          dentistName: dentist.name,
          branchName: primaryBranch.name ?? null,
        }
      : primaryVisit
        ? {
            id: primaryVisit._id,
            title: primaryVisit.title ?? null,
            dentistName: dentist.name,
            branchName: null,
          }
        : null;

  return {
    id: invoice._id,
    invoiceNumber: String(invoice.invoiceNumber),
    patientId: invoice.patientId,
    dentistId: invoice.dentistId,
    organizationId: invoice.clinicId,
    visitId: invoice.visitId ?? null,
    treatmentPlanId: invoice.treatmentPlanId ?? null,
    title,
    totalAmount: String(totalAmount),
    paidAmount: String(paidAmount),
    balance: String(balance),
    status: mapLegacyInvoiceStatus(invoice) ?? "pending",
    billingTargetType: invoice.treatmentPlanId ? "treatment_plan" : "visit",
    patient,
    billingPatient,
    familyHeadPatient,
    billingPatientOverrideId: invoice.billingPatientId ?? null,
    branchName,
    dentistName: dentist.name,
    hasTreatments: totalAmount > 0,
    treatmentCount: totalAmount > 0 ? 1 : 0,
    paymentCount: paidAmount > 0 ? 1 : 0,
    visitDetails: primaryVisitSummary,
    visit: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistId: invoice.dentistId,
          dentistName: primaryVisitSummary.dentistName,
          commissionRate: dentist.commissionRate,
          startTime: toIsoTimestamp(primaryVisit?.scheduledAt),
          scheduledAt: toIsoTimestamp(primaryVisit?.scheduledAt),
          branchName: primaryVisitSummary.branchName,
          notes: primaryVisit?.notes ?? null,
        }
      : null,
    treatmentPlan: plan
      ? {
          id: plan._id,
          title: plan.title ?? null,
        }
      : null,
    visits: [] as VisitSummaryReadModel[],
    treatments: [] as InvoiceTreatmentRow[],
    payments: [] as PaymentReadModel[],
    totalDurationMinutes: 0,
    createdAt: toRequiredIsoTimestamp(invoice.createdAt),
    updatedAt: toRequiredIsoTimestamp(invoice.updatedAt),
  };
}

export async function buildVisitReadModel(ctx: ReadCtx, visit: Doc<"visits">) {
  const [branch, dentist, patient, toothTreatments, stockItems, invoice] =
    await Promise.all([
      ctx.db.get(visit.branchId),
      getDentistSnapshot(ctx, visit.dentistId),
      ctx.db.get(visit.patientId),
      listVisitToothTreatments(ctx, visit._id),
      listVisitStockItems(ctx, visit._id),
      visit.treatmentPlanId
        ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
        : getInvoiceByVisit(ctx, visit._id),
    ]);

  const treatmentPriceOverrides: Record<string, number> = {};
  for (const line of toothTreatments) {
    if (typeof line.priceOverride === "number") {
      treatmentPriceOverrides[line.treatmentId] = line.priceOverride;
    }
  }

  const patientArrived = hasPatientArrived(visit);

  return {
    id: visit._id,
    patientId: visit.patientId,
    patientName: patient ? formatPatientName(patient) : "",
    dentistId: visit.dentistId,
    branchId: branch ? getBranchPublicId(branch) : visit.branchId,
    treatmentPlanId: visit.treatmentPlanId ?? null,
    organizationId: visit.clinicId,
    title: visit.title ?? null,
    notes: visit.notes ?? null,
    treatmentPriceOverrides,
    dentition: getDentitionForVisit(visit),
    status: mapVisitStatus(visit),
    scheduledAt: toIsoTimestamp(visit.scheduledAt),
    endTime: toIsoTimestamp(visit.endTime),
    checkedInAt: null,
    completedAt: toIsoTimestamp(visit.completedAt),
    patientArrived,
    patientArrivedAt: null,
    lateByMinutes: null,
    cancellationReason: visit.cancellationReason ?? null,
    totalPrice: visit.totalPrice,
    dentistName: dentist.name,
    isDentistArchived: dentist.isArchived,
    toothTreatments,
    stockItems,
    invoiceId: invoice?._id ?? null,
    invoiceStatus: mapLegacyInvoiceStatus(invoice),
    invoicePaidAmount: invoice?.paidAmount ?? null,
    createdAt: toRequiredIsoTimestamp(visit.createdAt),
    updatedAt: toRequiredIsoTimestamp(visit.updatedAt),
  };
}

async function buildPaymentReadModels(ctx: ReadCtx, invoice: Doc<"invoices">) {
  const [payments, dentist] = await Promise.all([
    ctx.db
      .query("payments")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
      .collect(),
    getDentistSnapshot(ctx, invoice.dentistId),
  ]);

  return payments
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((payment, index) => ({
      id: payment._id,
      invoiceId: payment.invoiceId,
      patientId: payment.patientId,
      paidByPatientId: payment.paidByPatientId,
      paidByPatientName: payment.paidByPatientNameSnapshot.trim() || "",
      organizationId: payment.clinicId,
      paymentNumber: payments.length - index,
      amount: String(payment.amount),
      paymentMethod: mapPaymentMethodToApi(payment.method),
      sourceType:
        payment.method === "credit" ? "patient_balance" : "direct_payment",
      isReadOnly: payment.method === "credit",
      reference: null,
      receivedAt: toRequiredIsoTimestamp(payment.paidAt),
      notes: payment.notes ?? null,
      createdAt: toRequiredIsoTimestamp(payment.createdAt),
      updatedAt: toRequiredIsoTimestamp(payment.createdAt),
      viewerDentistShare:
        typeof dentist.commissionRate === "number"
          ? String((payment.effectiveAmount * dentist.commissionRate) / 100)
          : undefined,
    }));
}

export async function buildInvoiceReadModel(
  ctx: ReadCtx,
  invoice: Doc<"invoices">,
) {
  const [patientDoc, payments, visit, plan, dentist] = await Promise.all([
    ctx.db.get(invoice.patientId),
    buildPaymentReadModels(ctx, invoice),
    invoice.visitId ? ctx.db.get(invoice.visitId) : null,
    invoice.treatmentPlanId ? ctx.db.get(invoice.treatmentPlanId) : null,
    getDentistSnapshot(ctx, invoice.dentistId),
  ]);
  const patient = toPatientSummary(invoice.patientId, patientDoc);
  const familyHeadPatient = await getFamilyHeadPatientSummary(ctx, patientDoc);
  const effectiveBillingPatientId = getEffectiveBillingPatientId(invoice);
  let billingPatient: ReturnType<typeof toPatientSummary>;
  if (effectiveBillingPatientId === invoice.patientId) {
    billingPatient = patient;
  } else if (
    familyHeadPatient !== null &&
    effectiveBillingPatientId === familyHeadPatient.id
  ) {
    billingPatient = familyHeadPatient;
  } else {
    const payerDoc = await ctx.db.get(effectiveBillingPatientId);
    billingPatient = toPatientSummary(effectiveBillingPatientId, payerDoc);
  }

  const visits = invoice.treatmentPlanId
    ? await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId)
    : visit && visit.deletedAt === undefined
      ? [visit]
      : [];

  const visitSummaries = await Promise.all(
    visits.map((item) => buildVisitSummary(ctx, item)),
  );

  const treatmentLines = (
    await Promise.all(
      visits.map((item) => listVisitToothTreatments(ctx, item._id)),
    )
  ).flat();
  const treatmentRows = groupInvoiceTreatmentRows(
    treatmentLines,
    invoice.dentistId,
  );
  const treatmentCount = treatmentRows.reduce(
    (sum, row) => sum + row.quantity,
    0,
  );

  const totalAmount = invoice.totalAmount;
  const paidAmount = invoice.paidAmount;
  const balance = Math.max(0, totalAmount - paidAmount);
  const primaryVisitSummary = visitSummaries[0] ?? null;
  const branchName = resolveInvoiceBranchName(visitSummaries);
  const title =
    visit?.title ??
    plan?.title ??
    (invoice.treatmentPlanId ? "Treatment plan invoice" : "Visit invoice");

  return {
    id: invoice._id,
    invoiceNumber: String(invoice.invoiceNumber),
    patientId: invoice.patientId,
    dentistId: invoice.dentistId,
    organizationId: invoice.clinicId,
    visitId: invoice.visitId ?? null,
    treatmentPlanId: invoice.treatmentPlanId ?? null,
    title,
    totalAmount: String(totalAmount),
    paidAmount: String(paidAmount),
    balance: String(balance),
    status: mapLegacyInvoiceStatus(invoice) ?? "pending",
    billingTargetType: invoice.treatmentPlanId ? "treatment_plan" : "visit",
    patient,
    billingPatient,
    familyHeadPatient,
    billingPatientOverrideId: invoice.billingPatientId ?? null,
    branchName,
    dentistName: dentist.name,
    hasTreatments: treatmentCount > 0,
    treatmentCount,
    paymentCount: payments.length,
    visitDetails: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistName: primaryVisitSummary.dentistName,
          branchName: primaryVisitSummary.branchName,
        }
      : null,
    visit: primaryVisitSummary
      ? {
          id: primaryVisitSummary.id,
          title: primaryVisitSummary.title,
          dentistId: invoice.dentistId,
          dentistName: primaryVisitSummary.dentistName,
          commissionRate: dentist.commissionRate,
          startTime: primaryVisitSummary.startTime,
          scheduledAt: primaryVisitSummary.scheduledAt ?? null,
          branchName: primaryVisitSummary.branchName,
          notes: primaryVisitSummary.notes,
        }
      : null,
    treatmentPlan: plan
      ? {
          id: plan._id,
          title: plan.title ?? null,
        }
      : null,
    visits: visitSummaries,
    treatments: treatmentRows,
    payments,
    totalDurationMinutes: 0,
    createdAt: toRequiredIsoTimestamp(invoice.createdAt),
    updatedAt: toRequiredIsoTimestamp(invoice.updatedAt),
  };
}

export async function buildTreatmentPlanReadModel(
  ctx: ReadCtx,
  plan: Doc<"treatmentPlans">,
) {
  const [visits, invoice] = await Promise.all([
    listLiveVisitsForPlan(ctx, plan._id),
    getInvoiceByTreatmentPlan(ctx, plan._id),
  ]);

  return {
    id: plan._id,
    patientId: plan.patientId,
    organizationId: plan.clinicId,
    title: plan.title ?? "",
    sortCreatedAt: toRequiredIsoTimestamp(
      getTreatmentPlanSortCreatedAt(plan, visits),
    ),
    invoice: invoice
      ? {
          id: invoice._id,
          invoiceNumber: String(invoice.invoiceNumber),
          totalAmount: String(invoice.totalAmount),
          paidAmount: String(invoice.paidAmount),
          balance: String(
            Math.max(0, invoice.totalAmount - invoice.paidAmount),
          ),
          status: mapLegacyInvoiceStatus(invoice) ?? "pending",
          createdAt: toRequiredIsoTimestamp(invoice.createdAt),
          updatedAt: toRequiredIsoTimestamp(invoice.updatedAt),
        }
      : null,
    visits: await Promise.all(
      visits.map((visit) => buildVisitSummary(ctx, visit)),
    ),
    createdAt: toRequiredIsoTimestamp(plan.createdAt),
    updatedAt: toRequiredIsoTimestamp(plan.updatedAt),
  };
}

export async function buildExpenseReadModel(
  ctx: ReadCtx,
  expense: Doc<"expenses">,
) {
  const isAllBranches = expense.allBranches === true;
  const branchSnapshot = expense.branchSnapshot ?? [];
  const branchSnapshotNames = branchSnapshot
    .map((branch) => branch.name.trim())
    .filter(Boolean);
  const branchSnapshotPublicIds = branchSnapshot
    .map((branch) => branch.publicId)
    .filter(Boolean);
  const [items, branch] = await Promise.all([
    ctx.db
      .query("expenseItems")
      .withIndex("by_expense", (q) => q.eq("expenseId", expense._id))
      .collect(),
    expense.branchId ? ctx.db.get(expense.branchId) : null,
  ]);

  const stockItems = await Promise.all(
    items.map((item) =>
      item.stockItemId ? ctx.db.get(item.stockItemId) : null,
    ),
  );
  const stockItemById = new Map(
    stockItems.filter(isLiveDoc).map((stockItem) => [stockItem._id, stockItem]),
  );

  return {
    id: expense._id,
    organizationId: expense.clinicId,
    branchId: branch ? getBranchPublicId(branch) : (expense.branchId ?? null),
    branchName: isAllBranches
      ? branchSnapshotNames.join(", ")
      : (branch?.name ?? ""),
    branchIds: isAllBranches
      ? branchSnapshotPublicIds
      : branch
        ? [getBranchPublicId(branch)]
        : [],
    branchNames: isAllBranches
      ? branchSnapshotNames
      : branch
        ? [branch.name]
        : [],
    isAllBranches,
    category: expense.category,
    totalAmount: String(expense.totalAmount),
    notes: expense.notes ?? null,
    items: items.map((item) => ({
      id: item._id,
      expenseId: item.expenseId,
      stockItemId: item.stockItemId ?? "",
      stockItemName: item.stockItemId
        ? (stockItemById.get(item.stockItemId)?.name ?? "")
        : (item.description ?? ""),
      quantity: item.quantity ?? 0,
      unitPrice: item.unitCost ?? item.totalCost,
      totalPrice: item.totalCost,
      createdAt: toRequiredIsoTimestamp(item.createdAt),
      updatedAt: toRequiredIsoTimestamp(item.updatedAt),
    })),
    createdAt: toRequiredIsoTimestamp(expense.createdAt),
    updatedAt: toRequiredIsoTimestamp(expense.updatedAt),
  };
}

export async function buildPrescriptionReadModel(
  ctx: ReadCtx,
  prescription: Doc<"prescriptions">,
) {
  const [dentist, medications] = await Promise.all([
    getDentistSnapshot(ctx, prescription.dentistId),
    ctx.db
      .query("prescriptionMedications")
      .withIndex("by_prescription", (q) =>
        q.eq("prescriptionId", prescription._id),
      )
      .collect(),
  ]);

  const sortedMedications = [...medications].sort(
    (a, b) =>
      ((a.sortOrder as number | undefined) ?? 0) -
      ((b.sortOrder as number | undefined) ?? 0),
  );

  return {
    id: prescription._id,
    patientId: prescription.patientId,
    dentistId: prescription.dentistId,
    organizationId: prescription.clinicId,
    clinicalDiagnosis:
      (prescription.clinicalDiagnosis as string | undefined) ??
      prescription.title ??
      null,
    status: prescription.status === "cancelled" ? "cancelled" : "active",
    notes: prescription.notes ?? null,
    dentistName: dentist.name,
    medications: sortedMedications.map((medication, index) => ({
      id: medication._id,
      medicineId: "",
      drugName: (medication.drugName as string | undefined) ?? medication.name,
      dosage: medication.dosage ?? null,
      route: (medication.route as string | undefined) ?? null,
      frequency: (medication.frequency as string | undefined) ?? null,
      duration: (medication.duration as string | undefined) ?? null,
      specialInstructions:
        (medication.specialInstructions as string | undefined) ??
        medication.instructions ??
        null,
      sortOrder: (medication.sortOrder as number | undefined) ?? index,
      createdAt: toRequiredIsoTimestamp(medication.createdAt),
      updatedAt: toRequiredIsoTimestamp(medication.updatedAt),
    })),
    medicationCount: sortedMedications.length,
    createdAt: toRequiredIsoTimestamp(prescription.createdAt),
    updatedAt: toRequiredIsoTimestamp(prescription.updatedAt),
  };
}
