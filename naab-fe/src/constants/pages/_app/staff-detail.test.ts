import { describe, expect, test } from 'bun:test';
import {
  DISPLAY_PERMISSION_RESOURCE_KEYS,
  STAFF_PERMISSION_UI_GROUPS,
  UI_PERMISSION_BACKEND_PERMISSION_NAMES
} from '@/constants/pages/_app/staff-detail';
import { applyStaffPermissionToggle } from '@/hooks/pages/_app/staff-detail/permission-toggle';

function permissionsAfterToggle(
  permissions: Iterable<string>,
  permissionName: string
) {
  return applyStaffPermissionToggle({
    currentPermissions: new Set(permissions),
    permissionGroups: STAFF_PERMISSION_UI_GROUPS,
    permissionName
  });
}

describe('staff detail permission groups', () => {
  test('places prescriptions beside medicines in the staff UI', () => {
    const medicinesIndex =
      DISPLAY_PERMISSION_RESOURCE_KEYS.indexOf('medicines');
    const prescriptionsIndex =
      DISPLAY_PERMISSION_RESOURCE_KEYS.indexOf('prescriptions');

    expect(Math.abs(medicinesIndex - prescriptionsIndex)).toBe(1);
  });

  test('families exposes create permission in the staff UI', () => {
    const families = STAFF_PERMISSION_UI_GROUPS.find(
      (group) => group.resource === 'families'
    );

    expect(
      families?.permissions.map((permission) => permission.action)
    ).toEqual(['read', 'create', 'update', 'manage_members']);
    expect(UI_PERMISSION_BACKEND_PERMISSION_NAMES['families:create']).toEqual([
      'families:create'
    ]);
  });

  test('allergies exposes delete permission in the staff UI', () => {
    const allergies = STAFF_PERMISSION_UI_GROUPS.find(
      (group) => group.resource === 'allergies'
    );

    expect(
      allergies?.permissions.map((permission) => permission.action)
    ).toEqual(['read', 'create', 'update', 'delete']);
    expect(UI_PERMISSION_BACKEND_PERMISSION_NAMES['allergies:delete']).toEqual([
      'allergies:delete'
    ]);
  });
});

describe('staff detail permission mapping', () => {
  test('maps staff create to invite and role selection permissions', () => {
    expect(UI_PERMISSION_BACKEND_PERMISSION_NAMES['staff:create']).toEqual([
      'staff:invite',
      'roles:read'
    ]);
  });

  test('does not expose a separate reports download permission', () => {
    const reports = STAFF_PERMISSION_UI_GROUPS.find(
      (group) => group.resource === 'reports'
    );

    expect(reports?.permissions.map((permission) => permission.action)).toEqual(
      ['read', 'create']
    );
    expect(
      UI_PERMISSION_BACKEND_PERMISSION_NAMES['reports:download']
    ).toBeUndefined();
  });

  test('maps prescription UI permissions to scoped backend permissions', () => {
    const prescriptions = STAFF_PERMISSION_UI_GROUPS.find(
      (group) => group.resource === 'prescriptions'
    );

    expect(
      prescriptions?.permissions.map((permission) => permission.action)
    ).toEqual(['read', 'create', 'update']);
    expect(
      UI_PERMISSION_BACKEND_PERMISSION_NAMES['prescriptions:read']
    ).toEqual(['my_prescriptions:read', 'other_prescriptions:read']);
    expect(
      UI_PERMISSION_BACKEND_PERMISSION_NAMES['prescriptions:create']
    ).toEqual(['my_prescriptions:create']);
    expect(
      UI_PERMISSION_BACKEND_PERMISSION_NAMES['prescriptions:update']
    ).toEqual(['my_prescriptions:update']);
    expect(
      UI_PERMISSION_BACKEND_PERMISSION_NAMES['prescriptions:attach']
    ).toBeUndefined();
  });

  test('maps invoice UI permissions to scoped backend permissions', () => {
    expect(UI_PERMISSION_BACKEND_PERMISSION_NAMES['invoices:read']).toEqual([
      'my_invoices:read'
    ]);
    expect(UI_PERMISSION_BACKEND_PERMISSION_NAMES['invoices:read_all']).toEqual(
      ['other_invoices:read']
    );
    expect(UI_PERMISSION_BACKEND_PERMISSION_NAMES['invoices:refund']).toEqual([
      'my_invoices:update',
      'my_invoices:delete',
      'other_invoices:update',
      'other_invoices:delete'
    ]);
  });
});

describe('staff detail permission dependency toggles', () => {
  test('enabling prescriptions create enables prescription and medicines view', () => {
    const permissions = permissionsAfterToggle([], 'prescriptions:create');

    expect([...permissions].sort()).toEqual([
      'medicines:read',
      'my_prescriptions:create',
      'my_prescriptions:read',
      'other_prescriptions:read'
    ]);
  });

  test('enabling visits and treatment plans view enables branches view', () => {
    const permissions = permissionsAfterToggle(
      [],
      'visits_treatment_plans:read'
    );

    expect([...permissions].sort()).toEqual([
      'branches:read',
      'my_treatment_plans:read',
      'my_visits:read',
      'treatments:read'
    ]);
  });

  test('enabling invoices view enables branches view', () => {
    const permissions = permissionsAfterToggle([], 'invoices:read');

    expect([...permissions].sort()).toEqual([
      'branches:read',
      'my_invoices:read',
      'treatments:read'
    ]);
  });

  test('enabling view all enables view and edit permissions', () => {
    const permissions = permissionsAfterToggle([], 'invoices:read_all');

    expect([...permissions].sort()).toEqual([
      'branches:read',
      'my_invoices:delete',
      'my_invoices:read',
      'my_invoices:update',
      'other_invoices:delete',
      'other_invoices:read',
      'other_invoices:update',
      'treatments:read'
    ]);
  });

  test('enabling create enables view for the same resource', () => {
    const permissions = permissionsAfterToggle([], 'patients:create');

    expect([...permissions].sort()).toEqual([
      'patients:create',
      'patients:read',
      'patients:read_all'
    ]);
  });

  test('enabling edit enables create and view for the same resource', () => {
    const permissions = permissionsAfterToggle([], 'patients:update');

    expect([...permissions].sort()).toEqual([
      'patients:create',
      'patients:read',
      'patients:read_all',
      'patients:update'
    ]);
  });

  test('enabling view all enables view, create, and edit for the same resource', () => {
    const permissions = permissionsAfterToggle([], 'patients:read_all');

    expect([...permissions].sort()).toEqual([
      'patients:create',
      'patients:read',
      'patients:read_all',
      'patients:update'
    ]);
  });

  test('removing view removes create, edit, and view all for the same resource', () => {
    const permissions = permissionsAfterToggle(
      [
        'patients:read',
        'patients:create',
        'patients:update',
        'patients:read_all'
      ],
      'patients:read'
    );

    expect([...permissions].sort()).toEqual([]);
  });

  test('removing patient create removes edit but leaves view access', () => {
    const permissions = permissionsAfterToggle(
      [
        'patients:read',
        'patients:create',
        'patients:update',
        'patients:read_all'
      ],
      'patients:create'
    );

    expect([...permissions].sort()).toEqual([
      'patients:read',
      'patients:read_all'
    ]);
  });

  test('removing patient edit leaves view and create access', () => {
    const permissions = permissionsAfterToggle(
      [
        'patients:read',
        'patients:create',
        'patients:update',
        'patients:read_all'
      ],
      'patients:update'
    );

    expect([...permissions].sort()).toEqual([
      'patients:create',
      'patients:read',
      'patients:read_all'
    ]);
  });

  test('removing medicines view removes prescriptions', () => {
    const permissions = permissionsAfterToggle(
      [
        'medicines:read',
        'medicines:create',
        'medicines:update',
        'my_prescriptions:read',
        'other_prescriptions:read',
        'my_prescriptions:create',
        'my_prescriptions:update'
      ],
      'medicines:read'
    );

    expect([...permissions].sort()).toEqual([]);
  });

  test('removing branches view removes visits and invoices permissions', () => {
    const permissions = permissionsAfterToggle(
      [
        'branches:read',
        'branches:create',
        'my_visits:read',
        'other_visits:read',
        'my_treatment_plans:read',
        'other_treatment_plans:read',
        'my_visits:create',
        'my_visits:update',
        'my_treatment_plans:create',
        'my_treatment_plans:update',
        'other_visits:create',
        'other_visits:update',
        'other_treatment_plans:create',
        'other_treatment_plans:update',
        'my_invoices:read',
        'other_invoices:read',
        'my_invoices:update',
        'my_invoices:delete',
        'other_invoices:update',
        'other_invoices:delete'
      ],
      'branches:read'
    );

    expect([...permissions].sort()).toEqual([]);
  });

  test('enabling create keeps existing edit and adds view', () => {
    const permissions = permissionsAfterToggle(
      ['patients:update'],
      'patients:create'
    );

    expect([...permissions].sort()).toEqual([
      'patients:create',
      'patients:read',
      'patients:update'
    ]);
  });
});
