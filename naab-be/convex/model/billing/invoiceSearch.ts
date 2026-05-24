import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { formatInvoiceDisplayId } from "@naab/shared/invoice-display";
import { getBranchPublicId } from "../branches";
import { listInvoiceLiveVisits } from "./invoiceVisits";
import { formatUserDisplayName } from "../users";
import { getEffectiveBillingPatientId } from "./invoicePayer";
import { buildSearchText } from "../searchText";

type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;

export async function buildInvoiceSearchText(
  ctx: ReadCtx,
  invoice: Doc<"invoices">,
): Promise<string> {
  const billingPatientId = getEffectiveBillingPatientId(invoice);
  const [patient, plan, visits, dentist] = await Promise.all([
    ctx.db.get(invoice.patientId),
    invoice.treatmentPlanId ? ctx.db.get(invoice.treatmentPlanId) : null,
    listInvoiceLiveVisits(ctx, invoice),
    ctx.db.get(invoice.dentistId),
  ]);
  const billingPatient =
    billingPatientId === invoice.patientId
      ? patient
      : await ctx.db.get(billingPatientId);
  const member = dentist ? await ctx.db.get(dentist.memberId) : null;
  const user = member ? await ctx.db.get(member.userId) : null;
  const branchNames = (
    await Promise.all(visits.map((visit) => ctx.db.get(visit.branchId)))
  ).flatMap((branch) =>
    branch ? [branch.name, getBranchPublicId(branch)] : [],
  );
  const invoiceNumber = String(invoice.invoiceNumber);

  return buildSearchText(
    invoiceNumber,
    formatInvoiceDisplayId(invoiceNumber),
    patient?.fullName,
    patient?.address,
    billingPatient?.fullName,
    billingPatient?.address,
    plan?.title,
    plan?.notes,
    visits.map((visit) => visit.title),
    visits.map((visit) => visit.notes),
    branchNames,
    user ? formatUserDisplayName(user) : null,
  );
}

export async function refreshInvoiceSearchText(
  ctx: WriteCtx,
  invoiceId: Id<"invoices">,
): Promise<void> {
  const invoice = await ctx.db.get(invoiceId);
  if (!invoice) {
    return;
  }

  const searchText = await buildInvoiceSearchText(ctx, invoice);
  if (invoice.searchText !== searchText) {
    await ctx.db.patch(invoice._id, { searchText });
  }
}

export async function refreshInvoiceSearchTextForPatient(
  ctx: WriteCtx,
  patientId: Id<"patients">,
): Promise<void> {
  const invoices = await ctx.db
    .query("invoices")
    .withIndex("by_patient", (q) => q.eq("patientId", patientId))
    .collect();

  for (const invoice of invoices) {
    await refreshInvoiceSearchText(ctx, invoice._id);
  }
}
