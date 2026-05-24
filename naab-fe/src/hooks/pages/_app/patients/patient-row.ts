import { isOptimisticPatientId } from '@/lib/convex/data/patients/optimistics';
import type { PatientListResponse } from '@/lib/convex/data/patients/types';
import type { PatientGender } from '@naab/shared/clinical';
import {
  type PatientActivityFilter,
  getPatientActivityFilter
} from '@/utils/common/patient-activity-filter';

export type PatientListItem = PatientListResponse['data'][number];

export interface PatientRow {
  id: string;
  customId: string | null;
  name: string;
  familyId: string | null;
  family: string | null | undefined;
  phone: string | null;
  email: string | null;
  address: string | null;
  registered: string;
  totalPaid: number;
  totalUnpaid: number;
  totalAmount: number;
  activityFilter: PatientActivityFilter;
  gender: PatientGender | null;
  dateOfBirth: string | null;
  visitCount: number;
  lastVisitAt: string | null;
  avatar: string | null;
  allergyIds: string[];
  primaryDentistId: string | null;
  isOptimistic: boolean;
}

export function mapPatientListItemToRow(
  item: PatientListItem,
  referenceTimestamp: number
): PatientRow {
  return {
    id: item.id,
    customId: item.customId,
    name: item.fullName,
    familyId: item.familyId ?? null,
    family: item.family?.name,
    phone: item.phone,
    email: item.email,
    address: item.address,
    registered: item.createdAt,
    totalPaid: item.totalPaid,
    totalUnpaid: item.totalUnpaid,
    totalAmount: item.totalPaid + item.totalUnpaid,
    activityFilter: getPatientActivityFilter({
      visitCount: item.visitCount,
      lastVisitAt: item.lastVisitAt,
      referenceTimestamp
    }),
    gender: item.gender,
    dateOfBirth: item.dateOfBirth,
    visitCount: item.visitCount,
    lastVisitAt: item.lastVisitAt,
    avatar: item.photoUrl,
    allergyIds: item.allergies.map((allergy) => allergy.allergyId),
    primaryDentistId: item.primaryDentistId ?? null,
    isOptimistic: isOptimisticPatientId(item.id)
  };
}
