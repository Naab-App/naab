import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { clinicMutation, clinicQuery } from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  requireDentistScopedAccess,
} from "./model/authz/owned";
import { requireAccessiblePatient } from "./model/authz/patients";
import { requireInvoice, requirePatient } from "./model/clinical/records";
import {
  ensureInvoice,
  resolveInvoiceOwnership,
  softDeleteInvoice,
} from "./model/billing/invoices";
import {
  buildInvoiceDetailedPage,
  getInvoiceReadModel,
  invoiceDetailedPageArgs,
} from "./model/billing/invoiceListing";
import { refreshInvoiceSearchText } from "./model/billing/invoiceSearch";
import { recomputeInvoice, recomputePatient } from "./model/billing/recompute";
import { buildInvoiceReadModel } from "./model/readModels";

export const listDetailedPage = clinicQuery({
  args: invoiceDetailedPageArgs,
  handler: async (ctx, args) => {
    if (args.patientId !== undefined) {
      await requireAccessiblePatient(ctx, args.patientId);
    }

    return buildInvoiceDetailedPage(ctx, args);
  },
});

export const getDetailed = clinicQuery({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: (ctx, args) => getInvoiceReadModel(ctx, args.invoiceId),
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

    return buildInvoiceReadModel(ctx, updated);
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

    await softDeleteInvoice(ctx, invoice._id);
    await recomputeInvoice(ctx, ctx.clinicId, invoice._id, ctx.userId);
    await recomputePatient(ctx, ctx.clinicId, invoice.patientId);

    return { invoiceId: invoice._id };
  },
});
