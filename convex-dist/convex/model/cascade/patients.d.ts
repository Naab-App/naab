import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
export declare function cascadeDeletePatient(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, patientId: Id<'patients'>, userId: Id<'users'>): Promise<void>;
