import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS, RBAC, SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest
} from './helpers';

describe('roles — listForClinic', () => {
  test('returns system roles before custom ones, in catalog order', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist',
      description: 'Tooth cleaning specialist',
      permissionNames: [PERMISSIONS.PATIENTS_READ]
    });

    const roles = await owner.authed.query(api.roles.listForClinic, { clinicId });
    const names = roles.map((role) => role.name);

    expect(names.slice(0, 5)).toEqual([
      SYSTEM_ROLES.OWNER,
      SYSTEM_ROLES.ADMIN,
      SYSTEM_ROLES.DENTIST,
      SYSTEM_ROLES.RECEPTIONIST,
      SYSTEM_ROLES.PATIENT
    ]);
    expect(names).toContain('hygienist');
  });

  test('seeds dentist default permissions from the role matrix', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const roles = await owner.authed.query(api.roles.listForClinic, { clinicId });
    const dentist = roles.find((role) => role.name === SYSTEM_ROLES.DENTIST);

    expect(dentist?.permissions.sort()).toEqual(
      [
        PERMISSIONS.DASHBOARD_READ,
        PERMISSIONS.PATIENTS_CREATE,
        PERMISSIONS.PATIENTS_READ,
        PERMISSIONS.PATIENTS_UPDATE,
        PERMISSIONS.MY_VISITS_CREATE,
        PERMISSIONS.MY_VISITS_READ,
        PERMISSIONS.MY_VISITS_UPDATE,
        PERMISSIONS.MY_TREATMENT_PLANS_CREATE,
        PERMISSIONS.MY_TREATMENT_PLANS_READ,
        PERMISSIONS.MY_TREATMENT_PLANS_UPDATE,
        PERMISSIONS.MY_INVOICES_READ,
        PERMISSIONS.MY_INVOICES_UPDATE,
        PERMISSIONS.MY_INVOICES_DELETE,
        PERMISSIONS.OTHER_INVOICES_UPDATE,
        PERMISSIONS.OTHER_INVOICES_DELETE,
        PERMISSIONS.MY_PRESCRIPTIONS_CREATE,
        PERMISSIONS.MY_PRESCRIPTIONS_READ,
        PERMISSIONS.MY_PRESCRIPTIONS_UPDATE,
        PERMISSIONS.OTHER_PRESCRIPTIONS_READ,
        PERMISSIONS.MEDICINES_READ,
        PERMISSIONS.BRANCHES_READ,
        PERMISSIONS.STAFF_READ,
        PERMISSIONS.ROLES_READ,
        PERMISSIONS.TREATMENTS_CREATE,
        PERMISSIONS.TREATMENTS_READ,
        PERMISSIONS.TREATMENTS_UPDATE,
        PERMISSIONS.ALLERGIES_CREATE,
        PERMISSIONS.ALLERGIES_READ,
        PERMISSIONS.ALLERGIES_UPDATE,
        PERMISSIONS.ALLERGIES_DELETE,
        PERMISSIONS.STOCK_READ,
        PERMISSIONS.FAMILIES_READ
      ].sort()
    );
  });

  test('seeds receptionist default permissions from the role matrix', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const roles = await owner.authed.query(api.roles.listForClinic, { clinicId });
    const receptionist = roles.find(
      (role) => role.name === SYSTEM_ROLES.RECEPTIONIST
    );

    expect(receptionist?.permissions.sort()).toEqual(
      [
        PERMISSIONS.DASHBOARD_READ,
        PERMISSIONS.PATIENTS_CREATE,
        PERMISSIONS.PATIENTS_READ,
        PERMISSIONS.PATIENTS_READ_ALL,
        PERMISSIONS.PATIENTS_UPDATE,
        PERMISSIONS.FAMILIES_CREATE,
        PERMISSIONS.FAMILIES_READ,
        PERMISSIONS.FAMILIES_UPDATE,
        PERMISSIONS.FAMILIES_MANAGE_MEMBERS,
        PERMISSIONS.MY_VISITS_CREATE,
        PERMISSIONS.MY_VISITS_READ,
        PERMISSIONS.MY_VISITS_UPDATE,
        PERMISSIONS.OTHER_VISITS_CREATE,
        PERMISSIONS.OTHER_VISITS_READ,
        PERMISSIONS.OTHER_VISITS_UPDATE,
        PERMISSIONS.MY_TREATMENT_PLANS_CREATE,
        PERMISSIONS.MY_TREATMENT_PLANS_READ,
        PERMISSIONS.MY_TREATMENT_PLANS_UPDATE,
        PERMISSIONS.OTHER_TREATMENT_PLANS_CREATE,
        PERMISSIONS.OTHER_TREATMENT_PLANS_READ,
        PERMISSIONS.OTHER_TREATMENT_PLANS_UPDATE,
        PERMISSIONS.MY_INVOICES_READ,
        PERMISSIONS.MY_INVOICES_UPDATE,
        PERMISSIONS.MY_INVOICES_DELETE,
        PERMISSIONS.OTHER_INVOICES_READ,
        PERMISSIONS.OTHER_INVOICES_UPDATE,
        PERMISSIONS.OTHER_INVOICES_DELETE,
        PERMISSIONS.MY_PRESCRIPTIONS_CREATE,
        PERMISSIONS.MY_PRESCRIPTIONS_READ,
        PERMISSIONS.MY_PRESCRIPTIONS_UPDATE,
        PERMISSIONS.OTHER_PRESCRIPTIONS_READ,
        PERMISSIONS.BRANCHES_READ,
        PERMISSIONS.STAFF_READ,
        PERMISSIONS.ROLES_READ,
        PERMISSIONS.STOCK_CREATE,
        PERMISSIONS.STOCK_READ,
        PERMISSIONS.STOCK_UPDATE,
        PERMISSIONS.STOCK_REFILL,
        PERMISSIONS.TREATMENTS_CREATE,
        PERMISSIONS.TREATMENTS_READ,
        PERMISSIONS.TREATMENTS_UPDATE,
        PERMISSIONS.ALLERGIES_CREATE,
        PERMISSIONS.ALLERGIES_READ,
        PERMISSIONS.ALLERGIES_UPDATE,
        PERMISSIONS.ALLERGIES_DELETE,
        PERMISSIONS.MEDICINES_CREATE,
        PERMISSIONS.MEDICINES_READ,
        PERMISSIONS.MEDICINES_UPDATE
      ].sort()
    );
  });
});

describe('roles — createCustom', () => {
  test('rejects names shorter than ROLE_NAME_MIN_LENGTH after trimming', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(api.roles.createCustom, {
        clinicId,
        name: ' a '
      });
      throw new Error('expected short name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_NAME_LENGTH_INVALID);
    }
  });

  test('rejects names longer than ROLE_NAME_MAX_LENGTH', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(api.roles.createCustom, {
        clinicId,
        name: 'x'.repeat(RBAC.ROLE_NAME_MAX_LENGTH + 1)
      });
      throw new Error('expected long name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_NAME_LENGTH_INVALID);
    }
  });

  test('rejects descriptions longer than ROLE_DESCRIPTION_MAX_LENGTH', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(api.roles.createCustom, {
        clinicId,
        name: 'hygienist',
        description: 'a'.repeat(RBAC.ROLE_DESCRIPTION_MAX_LENGTH + 1)
      });
      throw new Error('expected long description to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_DESCRIPTION_TOO_LONG);
    }
  });

  test('rejects names that collide with a system role (case-sensitive after trim)', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(api.roles.createCustom, {
        clinicId,
        name: SYSTEM_ROLES.DENTIST
      });
      throw new Error('expected duplicate role name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_NAME_TAKEN);
    }
  });

  test('rejects duplicate custom role names within the same clinic', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist'
    });
    try {
      await owner.authed.mutation(api.roles.createCustom, {
        clinicId,
        name: 'hygienist'
      });
      throw new Error('expected duplicate name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_NAME_TAKEN);
    }
  });

  test('the same custom role name can exist in two different clinics', async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: 'other-owner@example.com',
      name: 'Other Owner'
    });
    const otherClinic = await otherOwner.authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    await a.owner.authed.mutation(api.roles.createCustom, {
      clinicId: a.clinicId,
      name: 'hygienist'
    });
    const result = await otherOwner.authed.mutation(api.roles.createCustom, {
      clinicId: otherClinic.clinicId,
      name: 'hygienist'
    });
    expect(result.roleId).toBeDefined();
  });

  test('persists the requested permissions on the new role', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist',
      permissionNames: [PERMISSIONS.PATIENTS_READ, PERMISSIONS.STOCK_READ]
    });

    const roles = await owner.authed.query(api.roles.listForClinic, { clinicId });
    const role = roles.find((entry) => entry._id === roleId);
    expect(role?.permissions.sort()).toEqual(
      [PERMISSIONS.PATIENTS_READ, PERMISSIONS.STOCK_READ].sort()
    );
  });

  test('rejects creating a role that references an unknown permission name', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(api.roles.createCustom, {
        clinicId,
        name: 'hygienist',
        permissionNames: [PERMISSIONS.PATIENTS_READ, 'garbage:nope']
      });
      throw new Error('expected unknown permission to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.UNKNOWN_PERMISSION);
    }
  });
});

describe('roles — updatePermissions', () => {
  test('replaces the permission set wholesale', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist',
      permissionNames: [PERMISSIONS.PATIENTS_READ, PERMISSIONS.STOCK_READ]
    });

    const after = await owner.authed.mutation(api.roles.updatePermissions, {
      clinicId,
      roleId,
      permissionNames: [PERMISSIONS.TREATMENTS_READ]
    });

    expect(after.permissions).toEqual([PERMISSIONS.TREATMENTS_READ]);
  });

  test('rejects updating a system role with SYSTEM_ROLE_LOCKED', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const ownerRoleId = await getSystemRoleId(t, SYSTEM_ROLES.OWNER);

    try {
      await owner.authed.mutation(api.roles.updatePermissions, {
        clinicId,
        roleId: ownerRoleId,
        permissionNames: []
      });
      throw new Error('expected system role update to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.SYSTEM_ROLE_LOCKED);
    }
  });

  test('rejects updating a custom role that belongs to another clinic', async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: 'other-owner@example.com',
      name: 'Other Owner'
    });
    const other = await otherOwner.authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });
    const { roleId: foreignRoleId } = await otherOwner.authed.mutation(
      api.roles.createCustom,
      {
        clinicId: other.clinicId,
        name: 'hygienist'
      }
    );

    try {
      await a.owner.authed.mutation(api.roles.updatePermissions, {
        clinicId: a.clinicId,
        roleId: foreignRoleId,
        permissionNames: []
      });
      throw new Error('expected cross-clinic role update to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_DOES_NOT_BELONG_TO_CLINIC);
    }
  });
});

describe('roles — delete', () => {
  test('deletes a custom role with no members', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist'
    });

    await owner.authed.mutation(api.roles.delete, { clinicId, roleId });

    const role = await t.run(async (ctx) => await ctx.db.get(roleId));
    expect(role).toBeNull();
  });

  test('rejects deleting a role that is currently assigned to active members', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist'
    });

    const member = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });
    await t.run(async (ctx) => {
      await ctx.db.insert('clinicMembers', {
        userId: member.userId,
        clinicId,
        roleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await owner.authed.mutation(api.roles.delete, { clinicId, roleId });
      throw new Error('expected delete to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ROLE_ASSIGNED_TO_MEMBERS);
    }
  });

  test('a role assigned only to soft-deleted members can still be deleted', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist'
    });
    const member = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });
    await t.run(async (ctx) => {
      await ctx.db.insert('clinicMembers', {
        userId: member.userId,
        clinicId,
        roleId,
        status: 'active',
        joinedAt: Date.now(),
        deletedAt: Date.now()
      });
    });

    await owner.authed.mutation(api.roles.delete, { clinicId, roleId });

    const role = await t.run(async (ctx) => await ctx.db.get(roleId));
    expect(role).toBeNull();
  });

  test('rejects deleting a system role with SYSTEM_ROLE_LOCKED', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    try {
      await owner.authed.mutation(api.roles.delete, {
        clinicId,
        roleId: dentistRoleId
      });
      throw new Error('expected system role delete to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.SYSTEM_ROLE_LOCKED);
    }
  });

  test('cleans up rolePermissions rows when deleting a custom role', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: 'hygienist',
      permissionNames: [PERMISSIONS.PATIENTS_READ, PERMISSIONS.STOCK_READ]
    });
    await owner.authed.mutation(api.roles.delete, { clinicId, roleId });

    const remaining = await t.run(async (ctx) =>
      ctx.db
        .query('rolePermissions')
        .withIndex('by_role', (q) => q.eq('roleId', roleId))
        .collect()
    );
    expect(remaining).toHaveLength(0);
  });
});

describe('clinicMembers — updateRole', () => {
  test('cannot reassign a member to the owner role', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);
    const ownerRoleId = await getSystemRoleId(t, SYSTEM_ROLES.OWNER);

    const memberUser = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });
    const memberId = await t.run(async (ctx) =>
      ctx.db.insert('clinicMembers', {
        userId: memberUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      })
    );

    try {
      await owner.authed.mutation(api.clinicMembers.updateRole, {
        clinicId,
        memberId,
        roleId: ownerRoleId
      });
      throw new Error('expected updateRole to reject owner promotion');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.OWNER_ROLE_LOCKED);
    }
  });

  test('cannot demote the existing owner', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const ownerMember = await t.run(async (ctx) =>
      ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique()
    );
    if (!ownerMember) {
      throw new Error('owner membership missing');
    }

    try {
      await owner.authed.mutation(api.clinicMembers.updateRole, {
        clinicId,
        memberId: ownerMember._id,
        roleId: dentistRoleId
      });
      throw new Error('expected demotion of owner to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.OWNER_ROLE_LOCKED);
    }
  });

  test('promoting a member to dentist returns the seeded dentist profile', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberUser = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });
    const memberId = await t.run(async (ctx) =>
      ctx.db.insert('clinicMembers', {
        userId: memberUser.userId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: Date.now()
      })
    );

    const result = await owner.authed.mutation(api.clinicMembers.updateRole, {
      clinicId,
      memberId,
      roleId: dentistRoleId
    });

    expect(result.memberId).toBe(memberId);
    expect(result.role).toBe(SYSTEM_ROLES.DENTIST);
    expect(result.dentistId).not.toBeNull();
    expect(result.commissionRate).toBe(0);
  });

  test('changing a member role clears individual permission overrides', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);
    const receptionistRoleId = await getSystemRoleId(
      t,
      SYSTEM_ROLES.RECEPTIONIST
    );

    const memberUser = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });
    const memberId = await t.run(async (ctx) =>
      ctx.db.insert('clinicMembers', {
        userId: memberUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      })
    );

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.EXPENSES_CREATE,
      effect: 'grant'
    });
    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.PATIENTS_CREATE,
      effect: 'revoke'
    });

    const customized = await memberUser.authed.query(
      api.clinicMembers.getContext,
      { clinicId }
    );
    expect(customized.permissions).toContain(PERMISSIONS.EXPENSES_CREATE);
    expect(customized.permissions).not.toContain(PERMISSIONS.PATIENTS_CREATE);

    await owner.authed.mutation(api.clinicMembers.updateRole, {
      clinicId,
      memberId,
      roleId: receptionistRoleId
    });

    const remainingOverrides = await t.run(async (ctx) => {
      return await ctx.db
        .query('memberPermissionOverrides')
        .withIndex('by_member', (q) => q.eq('memberId', memberId))
        .collect();
    });
    expect(remainingOverrides).toHaveLength(0);

    const afterRoleChange = await memberUser.authed.query(
      api.clinicMembers.getContext,
      { clinicId }
    );
    expect(afterRoleChange.role).toBe(SYSTEM_ROLES.RECEPTIONIST);
    expect(afterRoleChange.permissions).toContain(PERMISSIONS.PATIENTS_CREATE);
    expect(afterRoleChange.permissions).not.toContain(
      PERMISSIONS.EXPENSES_CREATE
    );

    const response = await owner.authed.query(api.memberPermissions.getMember, {
      clinicId,
      memberId
    });
    expect(response.hasCustomPermissions).toBe(false);
    expect(response.overrides).toEqual([]);
  });

  test('cannot remove the owner membership', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const ownerMember = await t.run(async (ctx) =>
      ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique()
    );
    if (!ownerMember) {
      throw new Error('owner membership missing');
    }

    try {
      await owner.authed.mutation(api.clinicMembers.remove, {
        clinicId,
        memberId: ownerMember._id
      });
      throw new Error('expected owner removal to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.OWNER_MEMBERSHIP_LOCKED);
    }
  });
});
