import type { PatientAllergyItem } from '@/lib/convex/data/allergies/types';
import type {
  PatientFamilySummary,
  PatientResponse
} from '@/lib/convex/data/patients/types';

export interface PatientData {
  id: string;
  customId?: string | null;
  fullName: string;
  name: string;
  dateOfBirth?: string | null;
  age?: number | null;
  gender?: 'male' | 'female' | 'other' | null;
  isChild: boolean;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  notes?: string | null;
  avatar?: string | null;
  primaryDentistId?: string | null;
  familyId?: string | null;
  family?: PatientFamilySummary | null;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
  allergies: PatientAllergyItem[];
  hasDangerAllergy: boolean;
  availableBalance: number;
  userId?: string | null;
}

const EMPTY_PATIENT: PatientData = {
  id: '',
  customId: null,
  fullName: '',
  name: '',
  dateOfBirth: null,
  age: null,
  gender: null,
  isChild: false,
  email: null,
  phone: null,
  address: null,
  city: null,
  state: null,
  postalCode: null,
  country: null,
  notes: null,
  avatar: null,
  primaryDentistId: null,
  familyId: null,
  family: null,
  organizationId: '',
  createdAt: '',
  updatedAt: '',
  allergies: [],
  hasDangerAllergy: false,
  availableBalance: 0,
  userId: null
};

function resolvePatientAllergies(
  patientData: PatientResponse,
  livePatientAllergies?: PatientAllergyItem[]
): PatientAllergyItem[] {
  return livePatientAllergies ?? patientData.allergies;
}

export function mapPatientResponseToPatientData(
  patientData: PatientResponse,
  livePatientAllergies?: PatientAllergyItem[]
): PatientData {
  const allergies = resolvePatientAllergies(patientData, livePatientAllergies);

  return {
    id: patientData.id,
    customId: patientData.customId ?? null,
    fullName: patientData.fullName,
    name: patientData.fullName,
    dateOfBirth: patientData.dateOfBirth ?? null,
    age: patientData.age ?? null,
    gender: patientData.gender ?? null,
    isChild: patientData.isChild ?? false,
    phone: patientData.phone ?? null,
    email: patientData.email ?? null,
    address: patientData.address ?? null,
    city: patientData.city ?? null,
    state: patientData.state ?? null,
    postalCode: patientData.postalCode ?? null,
    country: patientData.country ?? null,
    notes: patientData.notes ?? null,
    avatar: patientData.photoUrl ?? null,
    primaryDentistId: patientData.primaryDentistId ?? null,
    familyId: patientData.familyId ?? null,
    family: patientData.family ?? null,
    organizationId: patientData.organizationId,
    createdAt: patientData.createdAt,
    updatedAt: patientData.updatedAt,
    allergies,
    hasDangerAllergy: allergies.some(
      (allergy) => allergy.dangerLevel === 'danger'
    ),
    availableBalance: patientData.availableBalance,
    userId: patientData.userId ?? null
  };
}

export function createPlaceholderPatient(patientId: string): PatientData {
  return {
    ...EMPTY_PATIENT,
    id: patientId
  };
}
