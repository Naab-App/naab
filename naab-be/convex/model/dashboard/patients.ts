import type { Doc, Id } from "../../_generated/dataModel";

export const DEFAULT_DASHBOARD_PATIENTS_PAGE_SIZE = 10;

export type DashboardPatientRow = {
  id: Id<"patients">;
  fullName: string;
  customId: string | null;
  phone: string | null;
  gender: "male" | "female" | "other" | null;
  lastVisitAt: number | null;
  createdAt: number;
};

export function toDashboardPatientRow(
  patient: Doc<"patients">,
): DashboardPatientRow {
  return {
    id: patient._id,
    fullName: patient.fullName.trim(),
    customId: patient.customId ?? null,
    phone: patient.phone ?? null,
    gender: patient.gender ?? null,
    lastVisitAt: patient.lastVisitAt ?? null,
    createdAt: patient.createdAt,
  };
}

export function parsePageCursor(cursor: string | null): number {
  if (!cursor) return 0;
  const parsed = Number.parseInt(cursor, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}
