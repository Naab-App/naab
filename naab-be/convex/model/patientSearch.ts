import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { buildSearchText } from "./searchText";

type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;

type PatientSearchFields = Pick<
  Doc<"patients">,
  "fullName" | "phone" | "email" | "customId"
>;

export function buildPatientSearchText(patient: PatientSearchFields): string {
  return buildSearchText(
    patient.fullName,
    patient.phone,
    patient.email,
    patient.customId,
  );
}

export async function refreshPatientSearchText(
  ctx: WriteCtx,
  patientId: Id<"patients">,
): Promise<void> {
  const patient = await ctx.db.get(patientId);
  if (!patient) {
    return;
  }

  const searchText = buildPatientSearchText(patient);
  if (patient.searchText !== searchText) {
    await ctx.db.patch(patient._id, { searchText });
  }
}

export async function getPatientSearchText(
  ctx: ReadCtx,
  patientId: Id<"patients">,
): Promise<string> {
  const patient = await ctx.db.get(patientId);

  return patient ? buildPatientSearchText(patient) : "";
}
