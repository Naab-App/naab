import type { Id } from './_generated/dataModel';
import { type AllergyDangerLevel } from './lib/clinical';
export interface PatientAllergyDTO {
    id: Id<'patientAllergies'>;
    allergyId: Id<'allergies'>;
    name: string;
    description: string | null;
    dangerLevel: AllergyDangerLevel;
}
export declare const listForPatient: import("convex/server").RegisteredQuery<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: PatientAllergyDTO[];
}>>;
export declare const assign: import("convex/server").RegisteredMutation<"public", {
    notes?: string | undefined;
    patientId: import("convex/values").GenericId<"patients">;
    allergyId: import("convex/values").GenericId<"allergies">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    patientAllergyId: import("convex/values").GenericId<"patientAllergies">;
}>>;
export declare const setForPatient: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    allergyIds: import("convex/values").GenericId<"allergies">[];
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: PatientAllergyDTO[];
}>>;
export declare const unassign: import("convex/server").RegisteredMutation<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    allergyId: import("convex/values").GenericId<"allergies">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    removed: boolean;
}>>;
