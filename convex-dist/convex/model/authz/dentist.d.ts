import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type ReadCtx = QueryCtx | MutationCtx;
export type DentistScopedAccess = 'all' | 'own' | 'none';
export declare function findDentistByMember(ctx: ReadCtx, memberId: Id<'clinicMembers'>): Promise<Doc<'dentists'> | null>;
export declare function resolveDentistUser(ctx: ReadCtx, dentistId: Id<'dentists'>): Promise<{
    dentist: Doc<'dentists'>;
    member: Doc<'clinicMembers'>;
    userId: Id<'users'>;
} | null>;
export declare function requireDentistForClinic(ctx: ReadCtx, clinicId: Id<'clinics'>, dentistId: Id<'dentists'>): Promise<Doc<'dentists'>>;
export declare function visitScopeFor(memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
}): DentistScopedAccess;
export declare function treatmentPlanScopeFor(memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
}): DentistScopedAccess;
export declare function invoiceScopeFor(memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
}): DentistScopedAccess;
export declare function prescriptionScopeFor(memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
}): DentistScopedAccess;
export declare function canAccessOwnedDentistResource(memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
}, resourceDentistId: Id<'dentists'> | null, ownReadPermission: string, otherReadPermission: string): boolean;
export {};
