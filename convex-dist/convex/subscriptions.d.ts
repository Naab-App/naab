export declare const getForActiveClinic: import("convex/server").RegisteredQuery<"public", {
    currentTimestamp?: number | undefined;
}, Promise<import("./lib/subscriptions").ClinicSubscriptionInfo | null>>;
export declare const getForClinic: import("convex/server").RegisteredQuery<"public", {
    currentTimestamp?: number | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("./lib/subscriptions").ClinicSubscriptionInfo>>;
export declare const getPlans: import("convex/server").RegisteredQuery<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    plans: readonly import("./lib/subscriptions").SubscriptionPlanCatalogItem[];
    currentPlan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE" | null;
}>>;
export declare const startTrial: import("convex/server").RegisteredMutation<"public", {
    plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    subscriptionId: import("convex/values").GenericId<"clinicSubscriptions">;
}>>;
export declare const changePlan: import("convex/server").RegisteredMutation<"public", {
    plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("./lib/subscriptions").ClinicSubscriptionInfo>>;
export declare const cancel: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("./lib/subscriptions").ClinicSubscriptionInfo>>;
export declare const restore: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("./lib/subscriptions").ClinicSubscriptionInfo>>;
export declare const adminStartTrial: import("convex/server").RegisteredMutation<"public", {
    clinicId: import("convex/values").GenericId<"clinics">;
    plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
}, Promise<{
    subscriptionId: import("convex/values").GenericId<"clinicSubscriptions">;
}>>;
export declare const adminActivatePlan: import("convex/server").RegisteredMutation<"public", {
    status?: "active" | "past_due" | "canceled" | undefined;
    cancelAtPeriodEnd?: boolean | undefined;
    periodEndsAt?: number | undefined;
    endFreeTrial?: boolean | undefined;
    clinicId: import("convex/values").GenericId<"clinics">;
    plan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
}, Promise<{
    subscriptionId: import("convex/values").GenericId<"clinicSubscriptions">;
}>>;
export declare const adminRemovePlan: import("convex/server").RegisteredMutation<"public", {
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    removedSubscriptionId: import("convex/values").GenericId<"clinicSubscriptions"> | null;
}>>;
export declare const adminSetUserSubscriptionEnded: import("convex/server").RegisteredMutation<"public", {
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    userId: import("convex/values").GenericId<"users">;
    ended: boolean;
}, Promise<{
    userId: import("convex/values").GenericId<"users">;
    clinicId: import("convex/values").GenericId<"clinics">;
    ended: boolean;
    subscriptionId: import("convex/values").GenericId<"clinicSubscriptions"> | null;
}>>;
export declare const adminExtendUserTrial: import("convex/server").RegisteredMutation<"public", {
    userId: import("convex/values").GenericId<"users">;
    days: number;
}, Promise<{
    userId: import("convex/values").GenericId<"users">;
    trialEndsAt: number;
    updatedSubscriptions: number;
}>>;
export declare const adminEndUserTrial: import("convex/server").RegisteredMutation<"public", {
    userId: import("convex/values").GenericId<"users">;
}, Promise<{
    userId: import("convex/values").GenericId<"users">;
    trialEndsAt: number;
    updatedSubscriptions: number;
}>>;
export declare const finalizeTransition: import("convex/server").RegisteredMutation<"internal", {
    transitionKind: "trial_expiry" | "period_end";
    subscriptionId: import("convex/values").GenericId<"clinicSubscriptions">;
    expectedVersion: number;
}, Promise<{
    applied: boolean;
    reason: "missing";
} | {
    applied: boolean;
    reason: "version_mismatch";
} | {
    applied: boolean;
    reason: "transition_mismatch";
} | {
    applied: boolean;
    reason: "trial_expired";
} | {
    applied: boolean;
    reason: "period_ended";
}>>;
