import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { getBranchPublicId } from "./branches";
import { toPublicExportJobStatus } from "./exportStatus";
import { buildSearchText } from "./searchText";
import { formatUserDisplayName } from "./users";

type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;

export async function buildExportJobSearchText(
  ctx: ReadCtx,
  job: Doc<"exportJobs">,
): Promise<string> {
  const [user, branch] = await Promise.all([
    ctx.db.get(job.createdBy),
    job.branchId ? ctx.db.get(job.branchId) : null,
  ]);

  return buildSearchText(
    user ? formatUserDisplayName(user) : null,
    user?.email,
    branch?.name,
    branch ? getBranchPublicId(branch) : null,
    job.entityType,
    job.format,
    toPublicExportJobStatus(job.status),
    job.duration,
    job.fileName,
    job.search,
    job.errorMessage,
  );
}

export async function refreshExportJobSearchText(
  ctx: WriteCtx,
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
