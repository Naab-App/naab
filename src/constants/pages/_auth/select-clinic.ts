import type { SelectClinicFormSchema } from '@/schemas/pages/_auth/select-clinic';

export const FORM_DEFAULT_VALUES: SelectClinicFormSchema = {
  clinicId: ''
};

export interface Clinic {
  id: string;
  name: string;
  address: string;
}

export const CLINICS: Clinic[] = [
  {
    id: '1',
    name: 'العيادة 1',
    address: 'عنوان العيادة 1'
  },
  {
    id: '2',
    name: 'العيادة 2',
    address: 'عنوان العيادة 2'
  },
  {
    id: '3',
    name: 'العيادة 3',
    address: 'عنوان العيادة 3'
  }
];
