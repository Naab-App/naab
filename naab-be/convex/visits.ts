import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { clinicMutation, clinicQuery } from "./functions";
import { visitDentitionValidator } from "./lib/clinical";
import { sortOrderValidator } from "./lib/validators";
import { requireAccessiblePatient } from "./model/authz/patients";
import { recomputePatient } from "./model/billing/recompute";
import { buildDetailedVisitList } from "./model/visits/detailedList";
import {
  addVisitStockItemRecord,
  addVisitToothTreatmentRecord,
  applyVisitUpdateRecord,
  createVisitRecord,
  removeVisitRecord,
  removeVisitStockItemRecord,
  removeVisitToothTreatmentRecord,
  updateVisitStockItemRecord,
  updateVisitToothTreatmentRecord,
} from "./model/visits/records";
import {
  getReadableVisit,
  listVisibleVisits,
} from "./model/visits/visibility";
import { buildVisitReadModel } from "./model/readModels";
import { createPerfTracker } from "./model/perf";

export const listDetailed = clinicQuery({
  args: {
    patientId: v.optional(v.id("patients")),
    dentistId: v.optional(v.id("dentists")),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("completed"),
        v.literal("cancelled"),
        v.literal("no_show"),
      ),
    ),
    date: v.optional(v.string()),
    start: v.optional(v.string()),
    end: v.optional(v.string()),
    excludeFinished: v.optional(v.boolean()),
    upcomingOnly: v.optional(v.boolean()),
    unpaidOnly: v.optional(v.boolean()),
    currentTimestamp: v.optional(v.number()),
    invoiceStatus: v.optional(
      v.union(v.literal("pending"), v.literal("partial"), v.literal("paid")),
    ),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    sortBy: v.optional(
      v.union(
        v.literal("createdAt"),
        v.literal("scheduledAt"),
        v.literal("status"),
      ),
    ),
    sortOrder: v.optional(sortOrderValidator),
  },
  handler: (ctx, args) => buildDetailedVisitList(ctx, args),
});

export const getDetailed = clinicQuery({
  args: {
    visitId: v.id("visits"),
  },
  handler: async (ctx, args) => {
    const visit = await getReadableVisit(ctx, args.visitId);

    return await buildVisitReadModel(ctx, visit);
  },
});

export const getToothHistoryByPatient = clinicQuery({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    await requireAccessiblePatient(ctx, args.patientId);
    const visits = (
      await listVisibleVisits(ctx, { includeEditableOthers: true })
    ).filter((visit) => visit.patientId === args.patientId);
    const detailedVisits = await Promise.all(
      visits.map((visit) => buildVisitReadModel(ctx, visit)),
    );
    const data = detailedVisits
      .flatMap((visit) =>
        visit.toothTreatments.map((treatment) => ({
          id: treatment.id,
          toothNumber: treatment.toothNumber,
          treatmentId: treatment.treatmentId,
          treatmentName: treatment.treatmentName,
          treatmentColor: treatment.treatmentColor,
          treatmentCode: treatment.treatmentCode ?? null,
          effectivePrice: treatment.effectivePrice,
          visitId: visit.id,
          visitTitle: visit.title ?? null,
          visitStatus: visit.status,
          visitDentition: visit.dentition,
          visitDate: visit.scheduledAt ?? visit.createdAt,
          dentistName: visit.dentistName ?? null,
        })),
      )
      .sort((a, b) => {
        const aTime = a.visitDate ? new Date(a.visitDate).getTime() : 0;
        const bTime = b.visitDate ? new Date(b.visitDate).getTime() : 0;
        return bTime - aTime;
      });

    return { data };
  },
});

export const getPatientPunctuality = clinicQuery({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    await requireAccessiblePatient(ctx, args.patientId);
    const visits = (
      await listVisibleVisits(ctx, { includeEditableOthers: true })
    ).filter((visit) => visit.patientId === args.patientId);
    const totalVisits = visits.length;
    const noShowVisits = visits.filter(
      (visit) => visit.status === "no_show",
    ).length;
    const completedVisits = visits.filter(
      (visit) => visit.status === "completed",
    ).length;
    const lateVisits = visits.filter((visit) => {
      if (
        typeof visit.scheduledAt !== "number" ||
        typeof visit.patientArrivedAt !== "number"
      ) {
        return false;
      }

      return visit.patientArrivedAt > visit.scheduledAt;
    }).length;
    const totalLateMinutes = visits.reduce((sum, visit) => {
      if (
        typeof visit.scheduledAt !== "number" ||
        typeof visit.patientArrivedAt !== "number"
      ) {
        return sum;
      }

      return (
        sum +
        Math.max(
          0,
          Math.round((visit.patientArrivedAt - visit.scheduledAt) / 60000),
        )
      );
    }, 0);
    const averageLateMinutes =
      lateVisits > 0 ? Math.round(totalLateMinutes / lateVisits) : null;
    const metrics = {
      totalVisits,
      checkedInVisits: completedVisits,
      onTimeVisits: Math.max(0, completedVisits - lateVisits),
      lateVisits,
      noShowVisits,
      averageLateMinutes,
    };

    return { ...metrics, data: metrics };
  },
});

export const create = clinicMutation({
  args: {
    patientId: v.id("patients"),
    dentistId: v.optional(v.id("dentists")),
    branchId: v.string(),
    treatmentPlanId: v.optional(v.id("treatmentPlans")),
    title: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    scheduledAt: v.optional(v.union(v.number(), v.null())),
    endTime: v.optional(v.union(v.number(), v.null())),
    status: v.optional(v.union(v.literal("draft"), v.literal("scheduled"))),
    dentition: v.optional(visitDentitionValidator),
  },
  handler: (ctx, args) => createVisitRecord(ctx, args),
});

export const update = clinicMutation({
  args: {
    visitId: v.id("visits"),
    dentistId: v.optional(v.id("dentists")),
    branchId: v.optional(v.string()),
    title: v.optional(v.union(v.string(), v.null())),
    notes: v.optional(v.union(v.string(), v.null())),
    scheduledAt: v.optional(v.union(v.number(), v.null())),
    endTime: v.optional(v.union(v.number(), v.null())),
    patientArrived: v.optional(v.boolean()),
    patientArrivedAt: v.optional(v.union(v.number(), v.null())),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("completed"),
        v.literal("cancelled"),
        v.literal("no_show"),
      ),
    ),
    cancellationReason: v.optional(v.union(v.string(), v.null())),
  },
  handler: (ctx, args) => applyVisitUpdateRecord(ctx, args),
});

export const remove = clinicMutation({
  args: {
    visitId: v.id("visits"),
  },
  handler: (ctx, args) => removeVisitRecord(ctx, args.visitId),
});

export const addToothTreatment = clinicMutation({
  args: {
    visitId: v.id("visits"),
    treatmentId: v.id("treatments"),
    toothNumber: v.number(),
    priceOverride: v.optional(v.number()),
  },
  handler: (ctx, args) => addVisitToothTreatmentRecord(ctx, args),
});

export const updateToothTreatment = clinicMutation({
  args: {
    visitToothTreatmentId: v.id("visitToothTreatments"),
    priceOverride: v.optional(v.union(v.number(), v.null())),
  },
  handler: (ctx, args) => updateVisitToothTreatmentRecord(ctx, args),
});

export const removeToothTreatment = clinicMutation({
  args: {
    visitToothTreatmentId: v.id("visitToothTreatments"),
  },
  handler: (ctx, args) =>
    removeVisitToothTreatmentRecord(ctx, args.visitToothTreatmentId),
});

export const batchSync = clinicMutation({
  args: {
    patientId: v.id("patients"),
    operations: v.object({
      createVisits: v.optional(
        v.array(
          v.object({
            patientId: v.id("patients"),
            dentistId: v.id("dentists"),
            branchId: v.string(),
            treatmentPlanId: v.optional(
              v.union(v.id("treatmentPlans"), v.null()),
            ),
            title: v.optional(v.union(v.string(), v.null())),
            notes: v.optional(v.union(v.string(), v.null())),
            treatmentPriceOverrides: v.optional(v.any()),
            scheduledAt: v.optional(v.union(v.string(), v.null())),
            endTime: v.optional(v.union(v.string(), v.null())),
            dentition: v.optional(visitDentitionValidator),
            clientTempId: v.optional(v.string()),
          }),
        ),
      ),
      updateVisits: v.optional(
        v.array(
          v.object({
            visitId: v.id("visits"),
            body: v.object({
              title: v.optional(v.union(v.string(), v.null())),
              notes: v.optional(v.union(v.string(), v.null())),
              treatmentPriceOverrides: v.optional(v.any()),
              status: v.optional(
                v.union(
                  v.literal("draft"),
                  v.literal("scheduled"),
                  v.literal("completed"),
                  v.literal("cancelled"),
                  v.literal("no_show"),
                ),
              ),
              scheduledAt: v.optional(v.union(v.string(), v.null())),
              endTime: v.optional(v.union(v.string(), v.null())),
              dentistId: v.optional(v.id("dentists")),
              branchId: v.optional(v.string()),
              cancellationReason: v.optional(v.union(v.string(), v.null())),
              patientArrived: v.optional(v.boolean()),
              patientArrivedAt: v.optional(v.union(v.string(), v.null())),
            }),
          }),
        ),
      ),
      deleteVisitIds: v.optional(v.array(v.id("visits"))),
      addTreatments: v.optional(
        v.array(
          v.object({
            visitId: v.string(),
            body: v.object({
              toothNumber: v.number(),
              treatmentId: v.id("treatments"),
              priceOverride: v.optional(v.union(v.number(), v.null())),
            }),
          }),
        ),
      ),
      removeTreatmentIds: v.optional(v.array(v.id("visitToothTreatments"))),
      updateTreatments: v.optional(
        v.array(
          v.object({
            toothTreatmentId: v.id("visitToothTreatments"),
            priceOverride: v.union(v.number(), v.null()),
          }),
        ),
      ),
      addStockItems: v.optional(
        v.array(
          v.object({
            visitId: v.string(),
            stockItemId: v.id("stockItems"),
            quantity: v.number(),
          }),
        ),
      ),
      removeStockItemIds: v.optional(v.array(v.id("visitStockItems"))),
      updateStockItems: v.optional(
        v.array(
          v.object({
            id: v.id("visitStockItems"),
            quantity: v.number(),
          }),
        ),
      ),
    }),
    syncInvoices: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const tracker = createPerfTracker("visits.batchSync", {
      createVisitCount: args.operations.createVisits?.length ?? 0,
      updateVisitCount: args.operations.updateVisits?.length ?? 0,
      deleteVisitCount: args.operations.deleteVisitIds?.length ?? 0,
      addTreatmentCount: args.operations.addTreatments?.length ?? 0,
      removeTreatmentCount: args.operations.removeTreatmentIds?.length ?? 0,
      updateTreatmentCount: args.operations.updateTreatments?.length ?? 0,
      addStockItemCount: args.operations.addStockItems?.length ?? 0,
      removeStockItemCount: args.operations.removeStockItemIds?.length ?? 0,
      updateStockItemCount: args.operations.updateStockItems?.length ?? 0,
    });
    const placeholderVisitIds = new Map<string, Id<"visits">>();
    const createdVisitIds: Id<"visits">[] = [];
    const createdVisitIdsByClientTempId: Record<string, Id<"visits">> = {};
    const changedVisitIds = new Set<Id<"visits">>();
    const removedVisitIds = new Set<Id<"visits">>();

    const markVisitChanged = (visitId: Id<"visits">) => {
      if (!removedVisitIds.has(visitId)) {
        changedVisitIds.add(visitId);
      }
    };

    const markVisitRemoved = (visitId: Id<"visits">) => {
      removedVisitIds.add(visitId);
      changedVisitIds.delete(visitId);
    };

    for (const [index, visit] of (
      args.operations.createVisits ?? []
    ).entries()) {
      const created = await createVisitRecord(ctx, {
        patientId: visit.patientId,
        dentistId: visit.dentistId,
        branchId: visit.branchId,
        treatmentPlanId: visit.treatmentPlanId ?? undefined,
        title: visit.title,
        notes: visit.notes,
        scheduledAt: visit.scheduledAt ? Date.parse(visit.scheduledAt) : null,
        endTime: visit.endTime ? Date.parse(visit.endTime) : null,
        status: visit.scheduledAt ? "scheduled" : "draft",
        dentition: visit.dentition,
      });
      const placeholder = `__temp_${index}__`;
      placeholderVisitIds.set(placeholder, created.visitId);
      createdVisitIds.push(created.visitId);
      markVisitChanged(created.visitId);
      if (visit.clientTempId) {
        createdVisitIdsByClientTempId[visit.clientTempId] = created.visitId;
      }
    }

    for (const update of args.operations.updateVisits ?? []) {
      await applyVisitUpdateRecord(ctx, {
        visitId: update.visitId,
        ...update.body,
        scheduledAt:
          update.body.scheduledAt === undefined
            ? undefined
            : update.body.scheduledAt
              ? Date.parse(update.body.scheduledAt)
              : null,
        endTime:
          update.body.endTime === undefined
            ? undefined
            : update.body.endTime
              ? Date.parse(update.body.endTime)
              : null,
        patientArrivedAt:
          update.body.patientArrivedAt === undefined
            ? undefined
            : update.body.patientArrivedAt
              ? Date.parse(update.body.patientArrivedAt)
              : null,
        patientArrived: update.body.patientArrived,
      });
      markVisitChanged(update.visitId);
    }

    for (const visitId of args.operations.deleteVisitIds ?? []) {
      await removeVisitRecord(ctx, visitId, {
        schedulePatientRecompute: false,
      });
      markVisitRemoved(visitId);
    }

    await tracker.measure("addTreatments", async () => {
      for (const treatment of args.operations.addTreatments ?? []) {
        const resolvedVisitId =
          placeholderVisitIds.get(treatment.visitId) ??
          (treatment.visitId as Id<"visits">);
        await addVisitToothTreatmentRecord(ctx, {
          visitId: resolvedVisitId,
          treatmentId: treatment.body.treatmentId,
          toothNumber: treatment.body.toothNumber,
          priceOverride:
            treatment.body.priceOverride === null
              ? undefined
              : treatment.body.priceOverride,
        });
        markVisitChanged(resolvedVisitId);
      }
    });

    for (const treatmentId of args.operations.removeTreatmentIds ?? []) {
      const result = await removeVisitToothTreatmentRecord(ctx, treatmentId);
      markVisitChanged(result.visitId);
    }

    for (const treatment of args.operations.updateTreatments ?? []) {
      const result = await updateVisitToothTreatmentRecord(ctx, {
        visitToothTreatmentId: treatment.toothTreatmentId,
        priceOverride: treatment.priceOverride,
      });
      markVisitChanged(result.visitId);
    }

    for (const stockItem of args.operations.addStockItems ?? []) {
      const resolvedVisitId =
        placeholderVisitIds.get(stockItem.visitId) ??
        (stockItem.visitId as Id<"visits">);
      await addVisitStockItemRecord(ctx, {
        visitId: resolvedVisitId,
        stockItemId: stockItem.stockItemId,
        quantity: stockItem.quantity,
      });
      markVisitChanged(resolvedVisitId);
    }

    for (const stockItemId of args.operations.removeStockItemIds ?? []) {
      const result = await removeVisitStockItemRecord(ctx, stockItemId);
      markVisitChanged(result.visitId);
    }

    for (const stockItem of args.operations.updateStockItems ?? []) {
      const result = await updateVisitStockItemRecord(ctx, {
        visitStockItemId: stockItem.id,
        quantity: stockItem.quantity,
      });
      markVisitChanged(result.visitId);
    }

    await tracker.measure("recomputePatient", () =>
      recomputePatient(ctx, ctx.clinicId, args.patientId)
    );

    const changedVisits = await tracker.measure("buildChangedVisits", async () =>
      (
        await Promise.all(
          Array.from(changedVisitIds).map(async (visitId) => {
            if (removedVisitIds.has(visitId)) {
              return null;
            }

            const visit = await ctx.db.get(visitId);
            if (!visit || visit.deletedAt !== undefined) {
              return null;
            }

            return buildVisitReadModel(ctx, visit);
          }),
        )
      ).filter((visit) => visit !== null)
    );

    tracker.finish({
      createdVisitCount: createdVisitIds.length,
      changedVisitCount: changedVisits.length,
      removedVisitCount: removedVisitIds.size,
    });

    return {
      patientId: args.patientId,
      changedVisits,
      removedVisitIds: Array.from(removedVisitIds),
      createdVisitIds,
      createdVisitIdsByClientTempId,
    };
  },
});
