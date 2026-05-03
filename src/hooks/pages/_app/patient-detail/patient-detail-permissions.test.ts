import { describe, expect, test } from 'bun:test';
import {
  DEFAULT_PATIENT_DETAIL_TAB,
  canAccessPatientDetailTab,
  resolvePatientDetailTabAfterPermissionChange
} from '@/hooks/pages/_app/patient-detail/patient-detail-permissions';

const fullAccess = {
  canViewInvoices: true,
  canViewPrescriptions: true,
  canViewClinical: true
};

describe('patient detail tab permissions', () => {
  test('hides invoices when invoice view permission is missing', () => {
    expect(
      canAccessPatientDetailTab('invoices', {
        ...fullAccess,
        canViewInvoices: false
      })
    ).toBe(false);
  });

  test('moves invoices back to patient information when permission is missing', () => {
    expect(
      resolvePatientDetailTabAfterPermissionChange('invoices', {
        ...fullAccess,
        canViewInvoices: false
      })
    ).toBe(DEFAULT_PATIENT_DETAIL_TAB);
  });
});
