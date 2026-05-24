export type PatientDetailTab =
  | 'patient-information'
  | 'teeth-diagram'
  | 'visit-history'
  | 'invoices'
  | 'prescriptions';

export interface PatientDetailTabAccessFlags {
  canViewInvoices: boolean;
  canViewPrescriptions: boolean;
  canViewClinical: boolean;
}
