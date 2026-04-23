import type { PatientSummaryListResponse } from '@/lib/convex/api';

export type FamilyCandidatePatient = PatientSummaryListResponse['data'][number];
