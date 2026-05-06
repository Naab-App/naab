export declare const recycleUnverifiedPasswordSignup: import("convex/server").RegisteredMutation<"internal", {
    email: string;
}, Promise<{
    recycled: boolean;
}>>;
/**
 * Ops-only: set password credential for an existing password provider account.
 * Run with deploy credentials, e.g. `node scripts/convex-cli.mjs run internal/auth:setPasswordForEmail --args '...'`.
 */
export declare const setPasswordForEmail: import("convex/server").RegisteredMutation<"internal", {
    email: string;
    newPassword: string;
}, Promise<{
    ok: true;
    userId: import("convex/values").GenericId<"users">;
}>>;
