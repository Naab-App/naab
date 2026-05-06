import type { ConvexCredentials } from '@convex-dev/auth/providers/ConvexCredentials';
import type { Value } from 'convex/values';
import type { DataModel } from '../../_generated/dataModel';
export type PasswordProfileParams = Record<string, Value | undefined>;
type AuthorizeCtx = Parameters<NonNullable<Parameters<typeof ConvexCredentials<DataModel>>[0]['authorize']>>[1];
export declare function buildPasswordProfile(params: PasswordProfileParams): {
    email: string;
    firstName?: string;
    lastName?: string;
    name?: string;
};
export declare function validatePasswordRequirements(password: string): void;
export declare function authorizePasswordSignIn(params: PasswordProfileParams, ctx: AuthorizeCtx): Promise<{
    userId: import("convex/values").GenericId<"users">;
    sessionId: import("convex/values").GenericId<"authSessions">;
} | {
    userId: any;
} | null>;
export {};
