import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../../_generated/server";
import { formatInvoiceDisplayId } from "../../lib/invoiceDisplay";
import { getBranchPublicId } from "../branches";
import { listLiveVisitsForPlan } from "../clinical/common";
import { formatUserDisplayName } from "../users";
import { getEffectiveBillingPatientId } from "./invoicePayer";
import { buildSearchText } from "../searchText";

type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;

async function getDentistName(
  ctx: ReadCtx,
  dentistId: Id<"dentists">,
): Promise<string | null> {
  const dentist = await ctx.db.get(dentistId);
  const member = dentist ? await ctx.db.get(dentist.memberId) : null;
  const user = member ? await ctx.db.get(member.userId) : null;

  return user ? formatUserDisplayName(user) : null;
}

async function getInvoiceVisits(ctx: ReadCtx, invoice: Doc<"invoices">) {
  if (invoice.treatmentPlanId) {
    return await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId);
  }
  if (!invoice.visitId) {
    return [];
  }

  const visit = await ctx.db.get(invoice.visitId);
  return visit && visit.deletedAt === undefined ? [visit] : [];
}

export async function buildInvoiceSearchText(
  ctx: ReadCtx,
  invoice: Doc<"invoices">,
): Promise<string> {
  const [patient, billingPatient, plan, visits, dentistName] =
    await Promise.all([
      ctx.db.get(invoice.patientId),
      ctx.db.get(getEffectiveBillingPatientId(invoice)),
      invoice.treatmentPlanId ? ctx.db.get(invoice.treatmentPlanId) : null,
      getInvoiceVisits(ctx, invoice),
      getDentistName(ctx, invoice.dentistId),
    ]);

  const branches = await Promise.all(
    visits.map((visit) => ctx.db.get(visit.branchId)),
  );
  const branchNames = branches.flatMap((branch) =>
    branch ? [branch.name, getBranchPublicId(branch)] : [],
  );
  const invoiceNumber = String(invoice.invoiceNumber);
  const visitTitles = visits.map((visit) => visit.title);
  const visitNotes = visits.map((visit) => visit.notes);

  return buildSearchText(
    invoiceNumber,
    formatInvoiceDisplayId(invoiceNumber),
    patient?.fullName,
    patient?.address,
    billingPatient?.fullName,
    billingPatient?.address,
    plan?.title,
    plan?.notes,
    visitTitles,
    visitNotes,
    branchNames,
    dentistName,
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
): Promise<number> {
  const invoices = await ctx.db
    .query("invoices")
    .withIndex("by_patient", (q) => q.eq("patientId", patientId))
    .collect();

  for (const invoice of invoices) {
    await refreshInvoiceSearchText(ctx, invoice._id);
  }

  return invoices.length;
}
