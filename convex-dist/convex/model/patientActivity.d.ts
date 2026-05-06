import type { Doc } from '../_generated/dataModel';
export declare const patientActivityFilterValidator: import("convex/values").VUnion<"recently_visited" | "idle" | "no_visits", [import("convex/values").VLiteral<"recently_visited", "required">, import("convex/values").VLiteral<"idle", "required">, import("convex/values").VLiteral<"no_visits", "required">], "required", never>;
export type PatientActivityFilter = 'recently_visited' | 'idle' | 'no_visits';
export declare function matchesPatientActivity(patient: Doc<'patients'>, activityFilter: PatientActivityFilter | undefined, referenceTimestamp: number): boolean;
