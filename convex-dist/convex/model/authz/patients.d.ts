import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;
export interface PatientAccessCtx extends ReadCtx {
    clinicId: Id<'clinics'>;
    userId: Id<'users'>;
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
}
export declare function canReadAllPatients(ctx: {
    permissions: ReadonlySet<string>;
}): boolean;
export declare function isPatientCreatedByUser(patient: Doc<'patients'>, userId: Id<'users'>): boolean;
export declare function filterAccessiblePatients<TPatient extends Doc<'patients'>>(ctx: PatientAccessCtx, patients: readonly TPatient[]): Promise<TPatient[]>;
export declare function canAccessPatient(ctx: PatientAccessCtx, patient: Doc<'patients'>): Promise<boolean>;
export declare function requireAccessiblePatient(ctx: PatientAccessCtx, patientId: Id<'patients'>): Promise<Doc<'patients'>>;
export {};
