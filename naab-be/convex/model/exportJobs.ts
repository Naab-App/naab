import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { BackendFilterRule } from "../lib/listing";
import {
  matchesFilterNode,
  matchesStringRule,
  parseFilterNode,
} from "../lib/listing";
import { getBranchPublicId } from "./branches";
import { toIsoTimestamp } from "./readModels";
import { buildSearchText, normalizeSearchTerm } from "./searchText";
import { formatUserDisplayName } from "./users";

type ExportDbCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;

export type PublicExportJobStatus = Exclude<
  Doc<"exportJobs">["status"],
  "processing"
>;

export function toPublicExportJobStatus(
  status: Doc<"exportJobs">["status"],
): PublicExportJobStatus {
  return status === "processing" ? "pending" : status;
}

async function loadExportJobRelations(ctx: ExportDbCtx, job: Doc<"exportJobs">) {
  const [user, branch] = await Promise.all([
    ctx.db.get(job.createdBy),
    job.branchId ? ctx.db.get(job.branchId) : null,
  ]);

  return { user, branch };
}

export async function buildExportJobSearchText(
  ctx: ExportDbCtx,
  job: Doc<"exportJobs">,
): Promise<string> {
  const { user, branch } = await loadExportJobRelations(ctx, job);

  return buildSearchText(
    user ? formatUserDisplayName(user) : null,
    user?.email,
    branch?.name,
    branch ? getBranchPublicId(branch) : null,
    job.entityType,
    job.format,
    toPublicExportJobStatus(job.status),
    job.fileName,
    job.search,
    job.errorMessage,
  );
}

export async function refreshExportJobSearchText(
  ctx: Pick<MutationCtx, "db">,
  exportJobId: Id<"exportJobs">,
): Promise<void> {
  const job = await ctx.db.get(exportJobId);
  if (!job) {
    return;
  }

  const searchText = await buildExportJobSearchText(ctx, job);
  if (job.searchText !== searchText) {
    await ctx.db.patch(job._id, { searchText });
  }
}

export interface ExportJobDto {
  id: Id<"exportJobs">;
  organizationId: Id<"clinics">;
  createdByUserId: Id<"users">;
  createdByName: string | null;
  entityType: Doc<"exportJobs">["entityType"];
  format: Doc<"exportJobs">["format"];
  status: PublicExportJobStatus;
  duration: Doc<"exportJobs">["duration"];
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

export async function enrichExportJob(
  ctx: Pick<QueryCtx, "db">,
  job: Doc<"exportJobs">,
): Promise<ExportJobDto> {
  const { user, branch } = await loadExportJobRelations(ctx, job);

  const createdByName = user
    ? formatUserDisplayName(user, "").trim() || null
    : null;

  return {
    id: job._id,
    organizationId: job.clinicId,
    createdByUserId: job.createdBy,
    createdByName,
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
    startedAt: toIsoTimestamp(job.startedAt),
    finishedAt: toIsoTimestamp(job.finishedAt),
    createdAt: toIsoTimestamp(job.createdAt)!,
    updatedAt: toIsoTimestamp(job.updatedAt)!,
  };
}

function matchesExportRule(
  job: ExportJobDto,
  rule: BackendFilterRule,
): boolean {
  switch (rule.field) {
    case "entityType":
      return matchesStringRule(job.entityType, rule.operator, rule.value);
    case "format":
      return matchesStringRule(job.format, rule.operator, rule.value);
    case "status":
      return matchesStringRule(job.status, rule.operator, rule.value);
    case "createdByName":
      return matchesStringRule(job.createdByName, rule.operator, rule.value);
    default:
      return true;
  }
}

function matchesListArgs(
  row: Doc<"exportJobs">,
  entityType: Doc<"exportJobs">["entityType"] | undefined,
  requestedStatus: PublicExportJobStatus | undefined,
): boolean {
  if (entityType !== undefined && row.entityType !== entityType) {
    return false;
  }
  if (
    requestedStatus !== undefined &&
    toPublicExportJobStatus(row.status) !== requestedStatus
  ) {
    return false;
  }

  return true;
}

async function loadExportJobs(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
  search: string | null,
  entityType: Doc<"exportJobs">["entityType"] | undefined,
): Promise<Doc<"exportJobs">[]> {
  if (search) {
    return ctx.db
      .query("exportJobs")
      .withSearchIndex("search_text", (q) => {
        const builder = q
          .search("searchText", search)
          .eq("clinicId", clinicId);
        return entityType === undefined
          ? builder
          : builder.eq("entityType", entityType);
      })
      .collect();
  }

  if (entityType !== undefined) {
    return ctx.db
      .query("exportJobs")
      .withIndex("by_clinic_and_entity_type", (q) =>
        q.eq("clinicId", clinicId).eq("entityType", entityType),
      )
      .order("desc")
      .collect();
  }

  return ctx.db
    .query("exportJobs")
    .withIndex("by_clinic_and_created_at", (q) => q.eq("clinicId", clinicId))
    .order("desc")
    .collect();
}

export async function listExportJobsPage(
  ctx: Pick<QueryCtx, "db">,
  clinicId: Id<"clinics">,
  args: {
    page: number;
    limit: number;
    entityType?: Doc<"exportJobs">["entityType"];
    requestedStatus?: PublicExportJobStatus;
    search?: string;
    filter?: string;
  },
) {
  const search = normalizeSearchTerm(args.search);
  const rows = await loadExportJobs(ctx, clinicId, search, args.entityType);
  const filteredRows = search
    ? rows
        .filter((row) =>
          matchesListArgs(row, args.entityType, args.requestedStatus),
        )
        .sort((left, right) => right.createdAt - left.createdAt)
    : rows.filter((row) =>
        matchesListArgs(row, args.entityType, args.requestedStatus),
      );
  const enriched = await Promise.all(
    filteredRows.map((row) => enrichExportJob(ctx, row)),
  );
  const filtered = enriched.filter((job) =>
    matchesFilterNode(job, parseFilterNode(args.filter), matchesExportRule),
  );
  const offset = (args.page - 1) * args.limit;

  return {
    data: filtered.slice(offset, offset + args.limit),
    total: filtered.length,
  };
}
