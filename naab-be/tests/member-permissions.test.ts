import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS, SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest
} from './helpers';

describe('memberPermissionOverrides — grant', () => {
  test('grants a permission the role does not normally have', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistUser = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: dentistUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    const beforeCtx = await dentistUser.authed.query(
      api.clinicMembers.getContext,
      { clinicId }
    );
    expect(beforeCtx.permissions).not.toContain(PERMISSIONS.EXPENSES_CREATE);

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.EXPENSES_CREATE,
      effect: 'grant'
    });

    const afterCtx = await dentistUser.authed.query(
      api.clinicMembers.getContext,
      { clinicId }
    );
    expect(afterCtx.permissions).toContain(PERMISSIONS.EXPENSES_CREATE);
  });

  test('granted permission is actually enforced at the handler boundary', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistUser = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: dentistUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await dentistUser.authed.mutation(api.expenses.create, {
        clinicId,
        category: 'other',
        title: 'Supplies',
        totalAmount: 50,
        items: []
      });
      throw new Error('expected dentist without grant to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.EXPENSES_CREATE,
      effect: 'grant'
    });

    const result = await dentistUser.authed.mutation(api.expenses.create, {
      clinicId,
      category: 'other',
      title: 'Supplies',
      totalAmount: 50,
      items: []
    });
    expect(result.id).toBeDefined();
  });
});

describe('memberPermissionOverrides — revoke', () => {
  test('revokes a permission the role normally has', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistUser = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: dentistUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    const beforeCtx = await dentistUser.authed.query(
      api.clinicMembers.getContext,
      { clinicId }
    );
    expect(beforeCtx.permissions).toContain(PERMISSIONS.PATIENTS_CREATE);

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.PATIENTS_CREATE,
      effect: 'revoke'
    });

    const afterCtx = await dentistUser.authed.query(
      api.clinicMembers.getContext,
      { clinicId }
    );
    expect(afterCtx.permissions).not.toContain(PERMISSIONS.PATIENTS_CREATE);

    try {
      await dentistUser.authed.mutation(api.patients.create, {
        clinicId,
        fullName: 'Ali Patient'
      });
      throw new Error('expected revoked dentist to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
  });

  test('owners ignore revoke overrides — wildcard always wins', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const ownerMember = await t.run(async (ctx) => {
      return await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique();
    });
    if (!ownerMember) {
      throw new Error('owner membership missing');
    }

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId: ownerMember._id,
      permissionName: PERMISSIONS.PATIENTS_CREATE,
      effect: 'revoke'
    });

    const ctx = await owner.authed.query(api.clinicMembers.getContext, {
      clinicId
    });
    expect(ctx.isOwner).toBe(true);
    expect(ctx.permissions).toContain('*');

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Patient'
    });
    expect(created.id).toBeDefined();
  });
});

describe('memberPermissionOverrides — upsert / remove', () => {
  test('upsertOverride flips effect from grant to revoke without duplicating rows', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistUser = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: dentistUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.PATIENTS_CREATE,
      effect: 'grant'
    });
    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.PATIENTS_CREATE,
      effect: 'revoke'
    });

    const overrides = await t.run(async (ctx) => {
      return await ctx.db
        .query('memberPermissionOverrides')
        .withIndex('by_member', (q) => q.eq('memberId', memberId))
        .collect();
    });

    expect(overrides).toHaveLength(1);
    expect(overrides[0]?.effect).toBe('revoke');
  });

  test('removeOverride brings the member back to the role baseline', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistUser = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: dentistUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.PATIENTS_CREATE,
      effect: 'revoke'
    });

    const blocked = await dentistUser.authed
      .query(api.clinicMembers.getContext, { clinicId })
      .then((ctx) => ctx.permissions.includes(PERMISSIONS.PATIENTS_CREATE));
    expect(blocked).toBe(false);

    await owner.authed.mutation(api.memberPermissions.removeOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.PATIENTS_CREATE
    });

    const restored = await dentistUser.authed
      .query(api.clinicMembers.getContext, { clinicId })
      .then((ctx) => ctx.permissions.includes(PERMISSIONS.PATIENTS_CREATE));
    expect(restored).toBe(true);
  });

  test('getMember returns hydrated override details separately from effective permissions', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentistUser = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: dentistUser.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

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

    const response = await owner.authed.query(api.memberPermissions.getMember, {
      clinicId,
      memberId
    });

    expect(response.hasCustomPermissions).toBe(true);
    expect(response.permissions).toContain(PERMISSIONS.EXPENSES_CREATE);
    expect(response.permissions).not.toContain(PERMISSIONS.PATIENTS_CREATE);
    expect(response.rolePermissions).toContain(PERMISSIONS.PATIENTS_CREATE);
    expect(response.overrides).toEqual([
      expect.objectContaining({
        permissionName: PERMISSIONS.EXPENSES_CREATE,
        effect: 'grant'
      }),
      expect.objectContaining({
        permissionName: PERMISSIONS.PATIENTS_CREATE,
        effect: 'revoke'
      })
    ]);
  });

  test('upsertOverride rejects unknown permission names', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const member = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);

    const memberId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: member.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await owner.authed.mutation(api.memberPermissions.upsertOverride, {
        clinicId,
        memberId,
        permissionName: 'nonsense:fake',
        effect: 'grant'
      });
      throw new Error('expected upsertOverride to reject unknown permission');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PERMISSION_NOT_FOUND);
    }
  });

  test('upsertOverride rejects a member from a different clinic', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: 'other-owner@example.com',
      name: 'Other Owner'
    });

    const otherClinic = await otherOwner.authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });
    const otherMember = await t.run(async (ctx) => {
      return await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', otherOwner.userId).eq('clinicId', otherClinic.clinicId)
        )
        .unique();
    });
    if (!otherMember) {
      throw new Error('other owner membership missing');
    }

    try {
      await owner.authed.mutation(api.memberPermissions.upsertOverride, {
        clinicId,
        memberId: otherMember._id,
        permissionName: PERMISSIONS.PATIENTS_CREATE,
        effect: 'grant'
      });
      throw new Error('expected cross-clinic override to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
    }
  });
});
