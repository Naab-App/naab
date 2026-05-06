import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
export declare function cascadeDeleteTreatmentPlan(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, treatmentPlanId: Id<'treatmentPlans'>, userId: Id<'users'>): Promise<void>;
