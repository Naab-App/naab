import type { Doc, Id } from "../../_generated/dataModel";
import type { ActiveClinicQueryCtx } from "../../functions";
import {
  getInvoiceByTreatmentPlan,
  getInvoiceByVisit,
} from "../billing/invoices";
import { getBranchPublicId } from "../branches";
import { patientName as formatPatientName } from "../clinical/common";
import { resolveDentistUser } from "../authz/dentist";
import { mapLegacyInvoiceStatus, mapVisitStatus } from "../readModels";
import { formatUserDisplayName } from "../users";

export type TodayVisitRow = {
  id: Id<"visits">;
  patientId: Id<"patients">;
  dentistId: Id<"dentists">;
  branchId: string;
  organizationId: Id<"clinics">;
  treatmentPlanId: Id<"treatmentPlans"> | null;
  patientName: string;
  dentistName: string;
  status: ReturnType<typeof mapVisitStatus>;
  scheduledAt: number;
  endTime: number | null;
  patientArrived: boolean;
  patientArrivedAt: number | null;
  title: string | null;
  notes: string | null;
  totalPrice: number;
  invoiceId: Id<"invoices"> | null;
  invoiceStatus: ReturnType<typeof mapLegacyInvoiceStatus>;
  invoicePaidAmount: number | null;
};

export async function hydrateTodayVisit(
  ctx: ActiveClinicQueryCtx,
  visit: Doc<"visits">,
): Promise<TodayVisitRow> {
  const [patient, branch, invoice, dentistResolved] = await Promise.all([
    ctx.db.get(visit.patientId),
    ctx.db.get(visit.branchId),
    visit.treatmentPlanId
      ? getInvoiceByTreatmentPlan(ctx, visit.treatmentPlanId)
      : getInvoiceByVisit(ctx, visit._id),
    resolveDentistUser(ctx, visit.dentistId),
  ]);
  const dentistUser = dentistResolved
    ? await ctx.db.get(dentistResolved.userId)
    : null;

  return {
    id: visit._id,
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    branchId: branch ? getBranchPublicId(branch) : visit.branchId,
    organizationId: visit.clinicId,
    treatmentPlanId: visit.treatmentPlanId ?? null,
    patientName: patient ? formatPatientName(patient) : "",
    dentistName: formatUserDisplayName(dentistUser),
    status: mapVisitStatus(visit),
    scheduledAt: visit.scheduledAt ?? 0,
    endTime: visit.endTime ?? null,
    patientArrived:
      visit.patientArrived ?? typeof visit.patientArrivedAt === "number",
    patientArrivedAt: null,
    title: visit.title ?? null,
    notes: visit.notes ?? null,
    totalPrice: visit.totalPrice,
    invoiceId: invoice?._id ?? null,
    invoiceStatus: mapLegacyInvoiceStatus(invoice),
    invoicePaidAmount: invoice?.paidAmount ?? null,
  };
}
