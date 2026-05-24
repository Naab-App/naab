import type { Doc } from "../_generated/dataModel";
import { buildSearchText } from "./searchText";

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
