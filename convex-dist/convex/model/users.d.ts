import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
type AuthCtx = QueryCtx | MutationCtx;
export declare function getCurrentUserId(ctx: AuthCtx): Promise<Id<'users'> | null>;
export declare function getCurrentUserOrNull(ctx: AuthCtx): Promise<Doc<'users'> | null>;
export declare function getCurrentUser(ctx: AuthCtx): Promise<Doc<'users'>>;
export declare function assertUserCanAuthenticate(user: unknown): void;
export declare function assertEmailVerified(user: {
    emailVerificationTime?: number;
}): void;
export declare function formatUserDisplayName(user: Pick<Doc<'users'>, 'firstName' | 'lastName' | 'name' | 'email'> | null): string;
export {};
