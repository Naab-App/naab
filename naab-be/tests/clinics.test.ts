import { describe, expect, test } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  createAuthedUser,
  expectAppErrorCode,
  insertSystemRole,
  makeTest
} from './helpers';

describe('clinics', () => {
  test('create bootstraps system roles on a fresh database', async () => {
    const t = makeTest();
    const { userId, authed } = await createAuthedUser(t);

    const result = await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    const snapshot = await t.run(async (ctx) => {
      const clinic = await ctx.db.get(result.clinicId);
      const user = await ctx.db.get(userId);
      const memberships = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', userId).eq('clinicId', result.clinicId)
        )
        .collect();
      const ownerRole = await ctx.db
        .query('roles')
        .withIndex('by_name_and_clinic', (q) =>
          q.eq('name', 'owner').eq('clinicId', null)
        )
        .unique();
      const branches = await ctx.db
        .query('branches')
        .withIndex('by_clinic', (q) => q.eq('clinicId', result.clinicId))
        .collect();
      const ownerMemberId = memberships[0]?._id;
      const dentistRows =
        ownerMemberId === undefined
          ? []
          : await ctx.db
              .query('dentists')
              .withIndex('by_member', (q) => q.eq('memberId', ownerMemberId))
              .collect();

      return { clinic, user, memberships, ownerRole, branches, dentistRows };
    });

    expect(snapshot.clinic?.name).toBe('Alpha Clinic');
    expect(snapshot.clinic?.slug).toBe('alpha-clinic');
    expect(snapshot.clinic?.currency).toBe('ILS');
    expect(snapshot.user?.activeClinicId).toBe(result.clinicId);
    expect(snapshot.memberships).toHaveLength(1);
    expect(snapshot.memberships[0]?.deletedAt).toBeUndefined();
    expect(snapshot.memberships[0]?.roleId).toBe(snapshot.ownerRole?._id);

    expect(snapshot.branches).toHaveLength(1);
    expect(snapshot.branches[0]?.name).toBe('Alpha Clinic');
    expect(snapshot.branches[0]?.isMain).toBe(true);
    expect(snapshot.branches[0]?.deletedAt).toBeUndefined();

    expect(snapshot.dentistRows).toHaveLength(1);
    expect(snapshot.dentistRows[0]?.deletedAt).toBeUndefined();
    expect(snapshot.dentistRows[0]?.memberId).toBe(snapshot.memberships[0]?._id);
    expect(snapshot.dentistRows[0]?.commissionRate).toBe(100);
  });

  test('create rejects duplicate slugs', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);

    await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    try {
      await authed.mutation(api.clinics.create, {
        name: 'Another Clinic',
        slug: 'alpha-clinic'
      });
      throw new Error('expected create to reject duplicate slugs');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.CLINIC_SLUG_TAKEN);
    }
  });

  test('create rejects unverified users', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t, { verified: false });

    try {
      await authed.mutation(api.clinics.create, {
        name: 'Alpha Clinic',
        slug: 'alpha-clinic'
      });
      throw new Error('expected create to reject unverified users');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.EMAIL_NOT_VERIFIED);
    }
  });

  test('backfillClinicBranches seeds a default main branch for clinics with zero branches', async () => {
    const t = makeTest();
    const { userId } = await createAuthedUser(t);

    const snapshotBefore = await t.run(async (ctx) => {
      const timestamp = Date.now();
      const emptyClinicId = await ctx.db.insert('clinics', {
        name: 'Legacy Clinic',
        slug: 'legacy-clinic',
        currency: 'ILS',
        ownerId: userId,
        createdAt: timestamp,
        updatedAt: timestamp
      });
      const healthyClinicId = await ctx.db.insert('clinics', {
        name: 'Healthy Clinic',
        slug: 'healthy-clinic',
        currency: 'ILS',
        ownerId: userId,
        createdAt: timestamp,
        updatedAt: timestamp
      });

      await ctx.db.insert('branches', {
        clinicId: healthyClinicId,
        name: 'Existing Branch',
        code: 'EXIST',
        isMain: true,
        createdAt: timestamp,
        updatedAt: timestamp
      });

      return { emptyClinicId, healthyClinicId };
    });

    const firstRun = await t.mutation(
      internal['internal/migrations'].backfillClinicBranches,
      {}
    );

    expect(firstRun).toEqual({
      totalClinics: 2,
      seeded: 1,
      skipped: 1
    });

    const snapshotAfter = await t.run(async (ctx) => {
      const emptyClinicBranches = await ctx.db
        .query('branches')
        .withIndex('by_clinic', (q) =>
          q.eq('clinicId', snapshotBefore.emptyClinicId)
        )
        .collect();
      const healthyClinicBranches = await ctx.db
        .query('branches')
        .withIndex('by_clinic', (q) =>
          q.eq('clinicId', snapshotBefore.healthyClinicId)
        )
        .collect();

      return { emptyClinicBranches, healthyClinicBranches };
    });

    expect(snapshotAfter.emptyClinicBranches).toHaveLength(1);
    expect(snapshotAfter.emptyClinicBranches[0]).toMatchObject({
      name: 'Legacy Clinic',
      code: 'MAIN',
      isMain: true
    });
    expect(snapshotAfter.emptyClinicBranches[0]?.deletedAt).toBeUndefined();
    expect(snapshotAfter.healthyClinicBranches).toHaveLength(1);
    expect(snapshotAfter.healthyClinicBranches[0]?.name).toBe('Existing Branch');

    const secondRun = await t.mutation(
      internal['internal/migrations'].backfillClinicBranches,
      {}
    );

    expect(secondRun).toEqual({
      totalClinics: 2,
      seeded: 0,
      skipped: 2
    });
  });

  test('backfillOwnerDentists seeds dentist rows for owners missing a profile', async () => {
    const t = makeTest();
    const { userId, authed } = await createAuthedUser(t);
    const ownerRoleId = await insertSystemRole(t, 'owner');

    const legacy = await t.run(async (ctx) => {
      const ts = Date.now();
      const clinicId = await ctx.db.insert('clinics', {
        name: 'Legacy Owner No Dentist',
        slug: 'legacy-owner-no-dentist',
        currency: 'ILS',
        ownerId: userId,
        createdAt: ts,
        updatedAt: ts
      });
      const memberId = await ctx.db.insert('clinicMembers', {
        userId,
        clinicId,
        roleId: ownerRoleId,
        status: 'active',
        joinedAt: ts
      });
      return { clinicId, memberId };
    });

    const { clinicId: modernClinicId } = await authed.mutation(api.clinics.create, {
      name: 'Modern Clinic',
      slug: 'modern-clinic'
    });

    const firstRun = await t.mutation(
      internal['internal/migrations'].backfillOwnerDentists,
      {}
    );

    expect(firstRun).toEqual({
      totalClinics: 2,
      seeded: 1,
      skippedAlreadyDentist: 1,
      skippedNoMember: 0,
      skippedInactiveMember: 0
    });

    const after = await t.run(async (ctx) => {
      const rows = await ctx.db
        .query('dentists')
        .withIndex('by_member', (q) => q.eq('memberId', legacy.memberId))
        .collect();
      const modernMember = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', userId).eq('clinicId', modernClinicId)
        )
        .first();
      const modernDentists = modernMember
        ? await ctx.db
            .query('dentists')
            .withIndex('by_member', (q) => q.eq('memberId', modernMember._id))
            .collect()
        : [];
      return { rows, modernDentists };
    });

    expect(after.rows).toHaveLength(1);
    expect(after.rows[0]?.deletedAt).toBeUndefined();
    expect(after.modernDentists).toHaveLength(1);

    const secondRun = await t.mutation(
      internal['internal/migrations'].backfillOwnerDentists,
      {}
    );

    expect(secondRun).toEqual({
      totalClinics: 2,
      seeded: 0,
      skippedAlreadyDentist: 2,
      skippedNoMember: 0,
      skippedInactiveMember: 0
    });
  });

  test('backfillDentistRoleProfiles seeds dentist rows for active dentist-role members', async () => {
    const t = makeTest();
    const { userId } = await createAuthedUser(t);
    const dentistRoleId = await insertSystemRole(t, 'dentist');
    const adminRoleId = await insertSystemRole(t, 'admin');

    const legacy = await t.run(async (ctx) => {
      const ts = Date.now();
      const clinicId = await ctx.db.insert('clinics', {
        name: 'Legacy Dentist Roles',
        slug: 'legacy-dentist-roles',
        currency: 'ILS',
        ownerId: userId,
        createdAt: ts,
        updatedAt: ts
      });
      const dentistUserId = await ctx.db.insert('users', {
        name: 'Dentist No Profile',
        email: 'dentist-no-profile@example.com'
      });
      const profiledDentistUserId = await ctx.db.insert('users', {
        name: 'Dentist With Profile',
        email: 'dentist-with-profile@example.com'
      });
      const pendingDentistUserId = await ctx.db.insert('users', {
        name: 'Pending Dentist',
        email: 'pending-dentist@example.com'
      });
      const adminUserId = await ctx.db.insert('users', {
        name: 'Admin Member',
        email: 'admin-member@example.com'
      });
      const dentistMemberId = await ctx.db.insert('clinicMembers', {
        userId: dentistUserId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: ts
      });
      const profiledDentistMemberId = await ctx.db.insert('clinicMembers', {
        userId: profiledDentistUserId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: ts
      });
      await ctx.db.insert('clinicMembers', {
        userId: pendingDentistUserId,
        clinicId,
        roleId: dentistRoleId,
        status: 'pending',
        joinedAt: ts
      });
      await ctx.db.insert('clinicMembers', {
        userId: adminUserId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: ts
      });
      await ctx.db.insert('dentists', {
        memberId: profiledDentistMemberId,
        color: '#4f46e5',
        commissionRate: 0,
        createdAt: ts,
        updatedAt: ts
      });

      return { dentistMemberId, profiledDentistMemberId };
    });

    const firstRun = await t.mutation(
      internal['internal/migrations'].backfillDentistRoleProfiles,
      {}
    );

    expect(firstRun).toEqual({
      totalMembers: 4,
      seeded: 1,
      skippedAlreadyDentist: 1,
      skippedInactiveMember: 1,
      skippedNonDentistRole: 1
    });

    const after = await t.run(async (ctx) => {
      const seededRows = await ctx.db
        .query('dentists')
        .withIndex('by_member', (q) => q.eq('memberId', legacy.dentistMemberId))
        .collect();
      const existingRows = await ctx.db
        .query('dentists')
        .withIndex('by_member', (q) =>
          q.eq('memberId', legacy.profiledDentistMemberId)
        )
        .collect();

      return { seededRows, existingRows };
    });

    expect(after.seededRows).toHaveLength(1);
    expect(after.seededRows[0]?.deletedAt).toBeUndefined();
    expect(after.existingRows).toHaveLength(1);

    const secondRun = await t.mutation(
      internal['internal/migrations'].backfillDentistRoleProfiles,
      {}
    );

    expect(secondRun).toEqual({
      totalMembers: 4,
      seeded: 0,
      skippedAlreadyDentist: 2,
      skippedInactiveMember: 1,
      skippedNonDentistRole: 1
    });
  });

  test('listForSelection marks the active clinic correctly', async () => {
    const t = makeTest();
    const ownerRoleId = await insertSystemRole(t, 'owner');
    const { userId, authed } = await createAuthedUser(t);

    const created = await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    const secondClinicId = await t.run(async (ctx) => {
      const clinicId = await ctx.db.insert('clinics', {
        name: 'Beta Clinic',
        slug: 'beta-clinic',
        currency: 'ILS',
        ownerId: userId,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      await ctx.db.insert('clinicMembers', {
        userId,
        clinicId,
        roleId: ownerRoleId,
        joinedAt: Date.now()
      });

      return clinicId;
    });

    const clinics = await authed.query(api.clinics.listForSelection, {
      currentTimestamp: Date.now()
    });

    expect(clinics).toHaveLength(2);
    expect(clinics.find((clinic) => clinic.id === created.clinicId)?.isActive).toBe(
      true
    );
    expect(clinics.find((clinic) => clinic.id === secondClinicId)?.isActive).toBe(
      false
    );
  });

  test('getActive returns null when the user has no active clinic', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);

    const activeClinic = await authed.query(api.clinics.getActive, {});

    expect(activeClinic).toBeNull();
  });

  test('listForSelection returns an empty list for fresh users without a timestamp', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);

    const clinics = await authed.query(api.clinics.listForSelection, {});

    expect(clinics).toEqual([]);
  });

  test('setActive succeeds for a member clinic', async () => {
    const t = makeTest();
    const ownerRoleId = await insertSystemRole(t, 'owner');
    const { userId, authed } = await createAuthedUser(t);

    await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    const secondClinicId = await t.run(async (ctx) => {
      const clinicId = await ctx.db.insert('clinics', {
        name: 'Beta Clinic',
        slug: 'beta-clinic',
        currency: 'ILS',
        ownerId: userId,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      await ctx.db.insert('clinicMembers', {
        userId,
        clinicId,
        roleId: ownerRoleId,
        joinedAt: Date.now()
      });

      return clinicId;
    });

    const result = await authed.mutation(api.clinics.setActive, {
      clinicId: secondClinicId
    });

    const activeUser = await t.run(async (ctx) => await ctx.db.get(userId));

    expect(result.clinicId).toBe(secondClinicId);
    expect(activeUser?.activeClinicId).toBe(secondClinicId);
  });

  test('setActive rejects non-members', async () => {
    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { userId, authed } = await createAuthedUser(t);

    const foreignClinicId = await t.run(async (ctx) => {
      return await ctx.db.insert('clinics', {
        name: 'Foreign Clinic',
        slug: 'foreign-clinic',
        currency: 'ILS',
        ownerId: userId,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    try {
      await authed.mutation(api.clinics.setActive, {
        clinicId: foreignClinicId
      });
      throw new Error('expected setActive to reject non-members');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }
  });

  test('removing a member clears their activeClinicId when that clinic is active', async () => {
    const t = makeTest();
    const ownerRoleId = await insertSystemRole(t, 'owner');
    const adminRoleId = await insertSystemRole(t, 'admin');
    const { userId: ownerUserId, authed: ownerAuthed } = await createAuthedUser(t, {
      email: 'owner@example.com',
      name: 'Owner'
    });
    const { userId: memberUserId } = await createAuthedUser(t, {
      email: 'member@example.com',
      name: 'Member'
    });

    const created = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    const memberId = await t.run(async (ctx) => {
      const createdMemberId = await ctx.db.insert('clinicMembers', {
        userId: memberUserId,
        clinicId: created.clinicId,
        roleId: adminRoleId,
        joinedAt: Date.now()
      });

      await ctx.db.patch(memberUserId, {
        activeClinicId: created.clinicId
      });

      return createdMemberId;
    });

    await ownerAuthed.mutation(api.clinicMembers.remove, {
      clinicId: created.clinicId,
      memberId
    });

    const snapshot = await t.run(async (ctx) => {
      return {
        removedUser: await ctx.db.get(memberUserId),
        removedMembership: await ctx.db.get(memberId),
        ownerUser: await ctx.db.get(ownerUserId),
        ownerRole: await ctx.db.get(ownerRoleId)
      };
    });

    expect(snapshot.removedMembership?.deletedAt).toBeTypeOf('number');
    expect(snapshot.removedUser?.activeClinicId).toBeUndefined();
    expect(snapshot.ownerUser?.activeClinicId).toBe(created.clinicId);
    expect(snapshot.ownerRole?.name).toBe('owner');
  });
});
