import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from "./functions";
import {
  exportJobDurationValidator,
  exportJobEntityTypeValidator,
  exportJobFormatValidator,
  exportJobStatusValidator,
} from "./lib/clinical";
import { AppError, ERROR_CODES } from "./lib/errors";
import { buildMeta, clampLimit, clampPage } from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { invoiceScopeFor } from "./model/authz/dentist";
import { requireBranchByExternalId } from "./model/branches";
import { now } from "./lib/time";
import {
  buildExportJobSearchText,
  enrichExportJob,
  listExportJobsPage,
  toPublicExportJobStatus,
} from "./model/exportJobs";

import {
  DEFAULT_EXPORT_LIST_LIMIT,
  MAX_EXPORT_LIST_LIMIT,
} from "@naab/shared/clinical";

export type { ExportJobDto } from "./model/exportJobs";

function requireEntityReadAccess(
  ctx: {
    dentistId: Id<"dentists"> | null;
    permissions: ReadonlySet<string>;
  },
  entityType: Doc<"exportJobs">["entityType"],
): void {
  switch (entityType) {
    case "expenses":
      requireClinicPermission(ctx, PERMISSIONS.EXPENSES_READ);
      return;
    case "invoices":
      if (invoiceScopeFor(ctx) === "none") {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      return;
    case "payments":
      requireClinicPermission(ctx, PERMISSIONS.PAYMENTS_READ);
      return;
    default:
      throw new AppError(ERROR_CODES.INTERNAL);
  }
}

export const list = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    status: v.optional(exportJobStatusValidator),
    entityType: v.optional(exportJobEntityTypeValidator),
    search: v.optional(v.string()),
    filter: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_READ);

    const limit = clampLimit(
      args.limit,
      DEFAULT_EXPORT_LIST_LIMIT,
      MAX_EXPORT_LIST_LIMIT,
    );
    const page = clampPage(args.page);
    const { data, total } = await listExportJobsPage(ctx, ctx.clinicId, {
      page,
      limit,
      entityType: args.entityType,
      requestedStatus:
        args.status === undefined
          ? undefined
          : toPublicExportJobStatus(args.status),
      search: args.search,
      filter: args.filter,
    });

    return { data, meta: buildMeta(total, page, limit) };
  },
});

export const get = clinicQuery({
  args: {
    exportJobId: v.id("exportJobs"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_READ);
    const job = await ctx.db.get(args.exportJobId);
    if (!job || job.clinicId !== ctx.clinicId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    return enrichExportJob(ctx, job);
  },
});

export const getDownloadUrl = clinicQuery({
  args: {
    exportJobId: v.id("exportJobs"),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_READ);

    const job = await ctx.db.get(args.exportJobId);
    if (!job || job.clinicId !== ctx.clinicId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    if (job.status === "pending" || job.status === "processing") {
      throw new AppError(ERROR_CODES.EXPORT_JOB_PROCESSING);
    }

    if (!job.storageId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_FILE_UNAVAILABLE);
    }

    const url = await ctx.storage.getUrl(job.storageId);
    if (!url) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_FILE_UNAVAILABLE);
    }

    return {
      url,
      fileName:
        job.fileName ??
        `export-${job._id}.${job.format === "xlsx" ? "xlsx" : "csv"}`,
      contentType:
        job.format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "text/csv",
    };
  },
});

export const create = clinicMutation({
  args: {
    entityType: exportJobEntityTypeValidator,
    format: exportJobFormatValidator,
    duration: exportJobDurationValidator,
    branchId: v.optional(v.string()),
    filtersJson: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_CREATE);
    requireEntityReadAccess(ctx, args.entityType);

    const branch = args.branchId
      ? await requireBranchByExternalId(ctx, ctx.clinicId, args.branchId)
      : null;

    const timestamp = now();
    const exportJobId = await ctx.db.insert("exportJobs", {
      clinicId: ctx.clinicId,
      createdBy: ctx.userId,
      entityType: args.entityType,
      format: args.format,
      status: "pending",
      duration: args.duration,
      branchId: branch?._id,
      filtersJson: args.filtersJson,
      search: args.search,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const job = await ctx.db.get(exportJobId);
    if (!job) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    await ctx.db.patch(exportJobId, {
      searchText: await buildExportJobSearchText(ctx, job),
    });

    await ctx.scheduler.runAfter(
      0,
      internal.internal.exports.processExportJob,
      { exportJobId },
    );

    return enrichExportJob(ctx, job);
  },
});
