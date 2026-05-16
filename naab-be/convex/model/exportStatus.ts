import type { Doc } from "../_generated/dataModel";

export type PublicExportJobStatus = Exclude<
  Doc<"exportJobs">["status"],
  "processing"
>;

export function toPublicExportJobStatus(
  status: Doc<"exportJobs">["status"],
): PublicExportJobStatus {
  return status === "processing" ? "pending" : status;
}
