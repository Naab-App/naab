import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
export declare function cascadeDeleteFamily(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, familyId: Id<'families'>): Promise<void>;
