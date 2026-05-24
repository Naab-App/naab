import { v } from "convex/values";
import { internal } from "../_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  buildExportFailureMessage,
  buildExportJobDataset,
} from "../model/exportGeneration";
import {
  buildExportXlsxBlob,
  CSV_CONTENT_TYPE,
  serialiseExportCsv,
} from "../model/exportFileFormats";
import { createNotification } from "../model/notifications";
import { refreshExportJobSearchText } from "../model/exportJobs";

export const beginProcessing = internalMutation({
  args: {
    exportJobId: v.id("exportJobs"),
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (exportJob.status === "cancelled") {
      return false;
    }
    if (exportJob.status === "completed" || exportJob.status === "failed") {
      return false;
    }

    const now = Date.now();
    await ctx.db.patch(exportJob._id, {
      errorMessage: undefined,
      startedAt: exportJob.startedAt ?? now,
      updatedAt: now,
    });
    await refreshExportJobSearchText(ctx, exportJob._id);

    return true;
  },
});

export const finalizeSuccess = internalMutation({
  args: {
    exportJobId: v.id("exportJobs"),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileSizeBytes: v.number(),
    rowCount: v.number(),
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (exportJob.status === "cancelled") {
      return false;
    }

    const now = Date.now();
    await ctx.db.patch(exportJob._id, {
      status: "completed",
      storageId: args.storageId,
      fileName: args.fileName,
      fileSizeBytes: args.fileSizeBytes,
      rowCount: args.rowCount,
      errorMessage: undefined,
      finishedAt: now,
      updatedAt: now,
    });
    await refreshExportJobSearchText(ctx, exportJob._id);
    await createNotification(ctx, {
      userId: exportJob.createdBy,
      clinicId: exportJob.clinicId,
      actorUserId: null,
      type: "export_ready",
      title: "Export is ready",
      body: `${args.fileName} is ready to download.`,
      actionUrl: "/reports",
      entityType: "export",
      entityId: exportJob._id,
      metadata: {
        exportJobId: exportJob._id,
        entityType: exportJob.entityType,
        fileName: args.fileName,
      },
    });

    return true;
  },
});

export const finalizeFailure = internalMutation({
  args: {
    exportJobId: v.id("exportJobs"),
    errorMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const exportJob = await ctx.db.get(args.exportJobId);
    if (!exportJob) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (exportJob.status === "cancelled") {
      return false;
    }

    const now = Date.now();
    await ctx.db.patch(exportJob._id, {
      status: "failed",
      errorMessage: args.errorMessage,
      finishedAt: now,
      updatedAt: now,
    });
    await refreshExportJobSearchText(ctx, exportJob._id);

    return true;
  },
});

export const getJobDataset = internalQuery({
  args: {
    exportJobId: v.id("exportJobs"),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.exportJobId);
    if (!job) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }
    if (job.status === "cancelled") {
      return null;
    }

    return await buildExportJobDataset(ctx, job);
  },
});

export const processExportJob = internalAction({
  args: {
    exportJobId: v.id("exportJobs"),
  },
  handler: async (ctx, args) => {
    const shouldContinue = await ctx.runMutation(
      internal.internal.exports.beginProcessing,
      {
        exportJobId: args.exportJobId,
      },
    );
    if (!shouldContinue) {
      return;
    }

    try {
      const dataset = await ctx.runQuery(
        internal.internal.exports.getJobDataset,
        {
          exportJobId: args.exportJobId,
        },
      );
      if (!dataset) {
        return;
      }

      const blob = dataset.fileName.endsWith(".xlsx")
        ? buildExportXlsxBlob(dataset)
        : new Blob([serialiseExportCsv(dataset)], { type: CSV_CONTENT_TYPE });
      const storageId = await ctx.storage.store(blob);
      const saved = await ctx.runMutation(
        internal.internal.exports.finalizeSuccess,
        {
          exportJobId: args.exportJobId,
          storageId,
          fileName: dataset.fileName,
          fileSizeBytes: blob.size,
          rowCount: dataset.rows.length,
        },
      );

      if (!saved) {
        await ctx.storage.delete(storageId);
      }
    } catch (error) {
      await ctx.runMutation(internal.internal.exports.finalizeFailure, {
        exportJobId: args.exportJobId,
        errorMessage: buildExportFailureMessage(error),
      });
    }
  },
});
