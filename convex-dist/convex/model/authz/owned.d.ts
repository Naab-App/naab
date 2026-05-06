import type { Id } from '../../_generated/dataModel';
type ScopedCtx = {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
};
export declare function resolveOwnedDentistTarget(ctx: ScopedCtx, requestedDentistId: Id<'dentists'> | undefined, ownCreatePermission: string, otherCreatePermission: string): Id<'dentists'>;
export declare function requireDentistScopedAccess(ctx: ScopedCtx, resourceDentistId: Id<'dentists'>, ownPermission: string, otherPermission: string): void;
export {};
