import type { Doc, Id } from "../../_generated/dataModel";
import type { ClinicQueryCtx } from "../../functions";
import { ERROR_CODES } from "../../lib/errors";
import { PERMISSIONS } from "../../lib/rbac/constants";
import { visitScopeFor } from "../authz/dentist";
import { requireDentistScopedReadAccess } from "../authz/owned";
import { requireVisit } from "../clinical/records";

export function canListEditableOtherVisits(ctx: ClinicQueryCtx): boolean {
  return ctx.permissions.has(PERMISSIONS.OTHER_VISITS_UPDATE);
}

export async function listVisibleVisits(
  ctx: ClinicQueryCtx,
  options?: { includeEditableOthers?: boolean },
) {
  const scope = visitScopeFor(ctx);
  if (scope === "none") {
    return [];
  }
  const includeEditableOthers =
    options?.includeEditableOthers === true && canListEditableOtherVisits(ctx);

  const visits = await ctx.db
    .query("visits")
    .withIndex("by_clinic", (q) => q.eq("clinicId", ctx.clinicId))
    .collect();

  return visits.filter((visit) => {
    if (visit.deletedAt !== undefined) {
      return false;
    }
    if (scope === "all" || includeEditableOthers) {
      return true;
    }

    return ctx.dentistId !== null && visit.dentistId === ctx.dentistId;
  });
}

export async function getReadableVisit(
  ctx: ClinicQueryCtx,
  visitId: Doc<"visits">["_id"],
) {
  const visit = await requireVisit(ctx, ctx.clinicId, visitId);
  requireDentistScopedReadAccess(
    ctx,
    visit.dentistId,
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ,
    ERROR_CODES.VISIT_NOT_FOUND,
  );

  return visit;
}
