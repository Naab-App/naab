import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { type SubscriptionPlanId, type SubscriptionSourceId, type SubscriptionStatusId } from '../lib/subscriptions';
type SubscriptionWriterCtx = Pick<MutationCtx, 'db' | 'scheduler'>;
interface PersistClinicSubscriptionInput {
    clinicId: Id<'clinics'>;
    plan: SubscriptionPlanId;
    status: SubscriptionStatusId;
    source: SubscriptionSourceId;
    cancelAtPeriodEnd?: boolean;
    stripeSubscriptionId?: string;
    trialStartedAt?: number;
    trialEndsAt?: number;
    periodEndsAt?: number;
    gracePeriodEndsAt?: number;
    trialConsumedPlans?: SubscriptionPlanId[];
    deactivatedAt?: number;
}
interface AccountTrialWindow {
    plan: SubscriptionPlanId;
    source: SubscriptionSourceId;
    startedAt: number;
    endsAt: number;
}
export declare function persistClinicSubscription(ctx: SubscriptionWriterCtx, input: PersistClinicSubscriptionInput): Promise<import("convex/values").GenericId<"clinicSubscriptions">>;
export declare function getCurrentAccountTrial(ctx: Pick<MutationCtx, 'db'>, userId: Id<'users'>): Promise<Doc<'accountTrials'> | null>;
export declare function upsertAccountTrial(ctx: Pick<MutationCtx, 'db'>, input: {
    userId: Id<'users'>;
    plan: SubscriptionPlanId;
    source: SubscriptionSourceId;
    startedAt: number;
    endsAt: number;
}): Promise<AccountTrialWindow>;
export declare function grantClinicPlanTrial(ctx: SubscriptionWriterCtx, input: {
    clinicId: Id<'clinics'>;
    accountUserId: Id<'users'>;
    plan: SubscriptionPlanId;
    source: Extract<SubscriptionSourceId, 'system_trial' | 'owner_trial' | 'admin'>;
    allowReuse?: boolean;
}): Promise<import("convex/values").GenericId<"clinicSubscriptions">>;
export declare function grantClinicPlanTrialIfAvailable(ctx: SubscriptionWriterCtx, input: {
    clinicId: Id<'clinics'>;
    accountUserId: Id<'users'>;
    plan: SubscriptionPlanId;
    source: Extract<SubscriptionSourceId, 'system_trial' | 'owner_trial' | 'admin'>;
}): Promise<import("convex/values").GenericId<"clinicSubscriptions"> | null>;
export declare function activateClinicPlan(ctx: SubscriptionWriterCtx, input: {
    clinicId: Id<'clinics'>;
    plan: SubscriptionPlanId;
    source: Extract<SubscriptionSourceId, 'manual' | 'stripe' | 'admin'>;
    periodEndsAt?: number;
    cancelAtPeriodEnd?: boolean;
    stripeSubscriptionId?: string;
    status?: Extract<SubscriptionStatusId, 'active' | 'past_due' | 'canceled'>;
}): Promise<import("convex/values").GenericId<"clinicSubscriptions">>;
export declare function changeClinicSubscriptionPlan(ctx: SubscriptionWriterCtx, input: {
    clinicId: Id<'clinics'>;
    accountUserId: Id<'users'>;
    plan: SubscriptionPlanId;
}): Promise<import("convex/values").GenericId<"clinicSubscriptions">>;
export declare function cancelClinicPlan(ctx: SubscriptionWriterCtx, clinicId: Id<'clinics'>): Promise<import("convex/values").GenericId<"clinicSubscriptions"> | null>;
export declare function restoreClinicPlan(ctx: SubscriptionWriterCtx, clinicId: Id<'clinics'>): Promise<import("convex/values").GenericId<"clinicSubscriptions"> | null>;
export declare function endClinicSubscriptionAccess(ctx: SubscriptionWriterCtx, clinicId: Id<'clinics'>): Promise<import("convex/values").GenericId<"clinicSubscriptions"> | null>;
export declare function restoreClinicSubscriptionAccess(ctx: SubscriptionWriterCtx, clinicId: Id<'clinics'>): Promise<import("convex/values").GenericId<"clinicSubscriptions">>;
export declare function removeClinicSubscription(ctx: SubscriptionWriterCtx, clinicId: Id<'clinics'>): Promise<import("convex/values").GenericId<"clinicSubscriptions"> | null>;
export {};
