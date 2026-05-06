import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
export declare function cascadeArchiveBranch(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, branchId: Id<'branches'>): Promise<void>;
