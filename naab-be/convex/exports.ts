import { v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import type { QueryCtx } from './_generated/server';
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission
} from './functions';
import type { BackendFilterRule } from './lib/listing';
import {
  exportJobDurationValidator,
  exportJobEntityTypeValidator,
  exportJobFormatValidator,
  exportJobStatusValidator
} from './lib/clinical';
import { AppError, ERROR_CODES } from './lib/errors';
import {
  buildMeta,
  clampLimit,
  clampPage,
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode
} from './lib/listing';
import { PERMISSIONS } from './lib/rbac/constants';
import { invoiceScopeFor } from './model/authz/dentist';
import { getBranchPublicId, requireBranchByExternalId } from './model/branches';
import { now } from './model/clinical/common';
import {
  buildExportJobSearchText,
  refreshExportJobSearchText
} from './model/exportSearch';
import {
  toPublicExportJobStatus,
  type PublicExportJobStatus
} from './model/exportStatus';
import { normalizeSearchTerm } from './model/searchText';

const DEFAULT_EXPORT_LIST_LIMIT = 10;
const MAX_EXPORT_LIST_LIMIT = 100;

export interface ExportJobDto {
  id: Id<'exportJobs'>;
  organizationId: Id<'clinics'>;
  createdByUserId: Id<'users'>;
  createdByName: string | null;
  entityType: Doc<'exportJobs'>['entityType'];
  format: Doc<'exportJobs'>['format'];
  status: PublicExportJobStatus;
  duration: Doc<'exportJobs'>['duration'];
  branchId: string | null;
  branchName: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  rowCount: number;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function isoOrNull(value: number | undefined | null): string | null {
  return typeof value === 'number' ? new Date(value).toISOString() : null;
}

function iso(value: number): string {
  return new Date(value).toISOString();
}

async function enrichExportJob(
  ctx: Pick<QueryCtx, 'db'>,
  job: Doc<'exportJobs'>
): Promise<ExportJobDto> {
  const [user, branch] = await Promise.all([
    ctx.db.get(job.createdBy),
    job.branchId ? ctx.db.get(job.branchId) : null
  ]);

  const createdByName =
    user && (user.firstName || user.lastName)
      ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim()
      : (user?.name ?? null);

  return {
    id: job._id,
    organizationId: job.clinicId,
    createdByUserId: job.createdBy,
    createdByName: createdByName && createdByName.length > 0 ? createdByName : null,
    entityType: job.entityType,
    format: job.format,
    status: toPublicExportJobStatus(job.status),
    duration: job.duration,
    branchId: branch ? getBranchPublicId(branch) : null,
    branchName: branch?.name ?? null,
    fileName: job.fileName ?? null,
    fileSizeBytes: job.fileSizeBytes ?? null,
    rowCount: job.rowCount ?? 0,
    errorMessage: job.errorMessage ?? null,
    startedAt: isoOrNull(job.startedAt ?? null),
    finishedAt: isoOrNull(job.finishedAt ?? null),
    createdAt: iso(job.createdAt),
    updatedAt: iso(job.updatedAt)
  };
}

function normaliseSearch(term: string | undefined): string | null {
  if (!term) {
    return null;
  }

  const trimmed = term.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : null;
}

function matchesSearch(job: ExportJobDto, search: string | null): boolean {
  if (!search) {
    return true;
  }

  const haystacks = [
    job.createdByName ?? '',
    job.branchName ?? '',
    job.entityType,
    job.format,
    job.status,
    job.duration,
    job.fileName ?? ''
  ];

  return haystacks.some((value) =>
    value.toString().toLowerCase().includes(search)
  );
}

function matchesExportRule(job: ExportJobDto, rule: BackendFilterRule): boolean {
  switch (rule.field) {
    case 'entityType':
      return matchesStringRule(job.entityType, rule.operator, rule.value);
    case 'format':
      return matchesStringRule(job.format, rule.operator, rule.value);
    case 'status':
      return matchesStringRule(job.status, rule.operator, rule.value);
    case 'createdByName':
      return matchesStringRule(job.createdByName, rule.operator, rule.value);
    default:
      return true;
  }
}

function requireEntityReadAccess(
  ctx: {
    dentistId: Id<'dentists'> | null;
    permissions: ReadonlySet<string>;
  },
  entityType: Doc<'exportJobs'>['entityType']
): void {
  switch (entityType) {
    case 'expenses':
      requireClinicPermission(ctx, PERMISSIONS.EXPENSES_READ);
      return;
    case 'invoices':
      if (invoiceScopeFor(ctx) === 'none') {
        throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
      return;
    case 'payments':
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
    filter: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_READ);

    const limit = clampLimit(
      args.limit,
      DEFAULT_EXPORT_LIST_LIMIT,
      MAX_EXPORT_LIST_LIMIT
    );
    const page = clampPage(args.page);
    const search = normaliseSearch(args.search);
    const filterNode = parseFilterNode(args.filter);
    const requestedStatus =
      args.status === undefined
        ? undefined
        : toPublicExportJobStatus(args.status);

    const rows = search
      ? await ctx.db
          .query('exportJobs')
          .withSearchIndex('search_text', (q) =>
            q.search('searchText', search).eq('clinicId', ctx.clinicId)
          )
          .collect()
      : args.entityType
        ? await ctx.db
            .query('exportJobs')
            .withIndex('by_clinic_and_entity_type', (q) =>
              q.eq('clinicId', ctx.clinicId).eq('entityType', args.entityType!)
            )
            .order('desc')
            .collect()
        : await ctx.db
            .query('exportJobs')
            .withIndex('by_clinic_and_created_at', (q) =>
              q.eq('clinicId', ctx.clinicId)
            )
            .order('desc')
            .collect();

    const statusFiltered = rows
      .filter(
        (row) =>
          (args.entityType === undefined || row.entityType === args.entityType) &&
          (requestedStatus === undefined ||
            toPublicExportJobStatus(row.status) === requestedStatus)
      )
      .sort((left, right) => right.createdAt - left.createdAt);

    const enriched = await Promise.all(
      statusFiltered.map((row) => enrichExportJob(ctx, row))
    );

    const matching = normalizeSearchTerm(args.search)
      ? enriched
      : enriched.filter((job) => matchesSearch(job, search));
    const filtered = matching.filter((job) =>
      matchesFilterNode(job, filterNode, matchesExportRule)
    );

    const total = filtered.length;
    const offset = (page - 1) * limit;
    const pageItems = filtered.slice(offset, offset + limit);

    return {
      data: pageItems,
      meta: buildMeta(total, page, limit)
    };
  }
});

export const get = clinicQuery({
  args: {
    exportJobId: v.id('exportJobs')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_READ);
    const job = await ctx.db.get(args.exportJobId);
    if (!job || job.clinicId !== ctx.clinicId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    return await enrichExportJob(ctx, job);
  }
});

export const getDownloadUrl = clinicQuery({
  args: {
    exportJobId: v.id('exportJobs')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_READ);

    const job = await ctx.db.get(args.exportJobId);
    if (!job || job.clinicId !== ctx.clinicId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    if (!job.storageId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    const url = await ctx.storage.getUrl(job.storageId);
    if (!url) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    return {
      url,
      fileName:
        job.fileName ??
        `export-${job._id}.${job.format === 'xlsx' ? 'xlsx' : 'csv'}`,
      contentType:
        job.format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv'
    };
  }
});

export const create = clinicMutation({
  args: {
    entityType: exportJobEntityTypeValidator,
    format: exportJobFormatValidator,
    duration: exportJobDurationValidator,
    branchId: v.optional(v.string()),
    filtersJson: v.optional(v.string()),
    search: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_CREATE);
    requireEntityReadAccess(ctx, args.entityType);

    const branch = args.branchId
      ? await requireBranchByExternalId(ctx, ctx.clinicId, args.branchId)
      : null;

    const timestamp = now();
    const exportJobId = await ctx.db.insert('exportJobs', {
      clinicId: ctx.clinicId,
      createdBy: ctx.userId,
      entityType: args.entityType,
      format: args.format,
      status: 'pending',
      duration: args.duration,
      branchId: branch?._id,
      filtersJson: args.filtersJson,
      search: args.search,
      createdAt: timestamp,
      updatedAt: timestamp
    });
    const insertedJob = await ctx.db.get(exportJobId);
    if (insertedJob) {
      await ctx.db.patch(exportJobId, {
        searchText: await buildExportJobSearchText(ctx, insertedJob)
      });
    }

    await ctx.scheduler.runAfter(0, internal.internal.exports.processExportJob, {
      exportJobId
    });

    const job = await ctx.db.get(exportJobId);
    if (!job) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    return await enrichExportJob(ctx, job);
  }
});

export const cancel = clinicMutation({
  args: {
    exportJobId: v.id('exportJobs')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.EXPORTS_CREATE);

    const job = await ctx.db.get(args.exportJobId);
    if (!job || job.clinicId !== ctx.clinicId) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    if (job.createdBy !== ctx.userId) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    if (job.status !== 'pending' && job.status !== 'processing') {
      return await enrichExportJob(ctx, job);
    }

    const timestamp = now();
    await ctx.db.patch(job._id, {
      status: 'cancelled',
      updatedAt: timestamp,
      finishedAt: timestamp
    });
    await refreshExportJobSearchText(ctx, job._id);

    const refreshed = await ctx.db.get(job._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.EXPORT_JOB_NOT_FOUND);
    }

    return await enrichExportJob(ctx, refreshed);
  }
});
