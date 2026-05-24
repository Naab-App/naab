import { describe, expect, test } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  DEFAULT_ALLERGY_COUNT,
  DEFAULT_FULL_MOUTH_TREATMENT_COUNT,
  DEFAULT_JAW_TREATMENT_COUNT,
  DEFAULT_MEDICINE_COUNT,
  DEFAULT_STOCK_ITEM_COUNT,
  DEFAULT_TOOTH_TREATMENT_COUNT,
  DEFAULT_TREATMENT_COUNT,
  DEFAULT_TREATMENT_SCOPE_BY_NAME
} from '../convex/model/clinicDefaults';
import {
  createAuthedUser,
  expectRejectedWithCode,
  insertSystemRole,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
const migrations = internal['internal/migrations'];

async function insertMemberClinic(
  t: T,
  userId: Id<'users'>,
  ownerRoleId: Id<'roles'>,
  name: string,
  slug: string
): Promise<Id<'clinics'>> {
  return t.run(async (ctx) => {
    const ts = Date.now();
    const clinicId = await ctx.db.insert('clinics', {
      name,
      slug,
      currency: 'ILS',
      ownerId: userId,
      createdAt: ts,
      updatedAt: ts
    });
    await ctx.db.insert('clinicMembers', {
      userId,
      clinicId,
      roleId: ownerRoleId,
      joinedAt: ts
    });
    return clinicId;
  });
}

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

    const membership = snapshot.memberships[0];
    const branch = snapshot.branches[0];
    const dentist = snapshot.dentistRows[0];

    expect(snapshot.clinic).toMatchObject({
      name: 'Alpha Clinic',
      slug: 'alpha-clinic',
      currency: 'ILS'
    });
    expect(snapshot.user?.activeClinicId).toBe(result.clinicId);
    expect(snapshot.memberships).toHaveLength(1);
    expect(membership?.deletedAt).toBeUndefined();
    expect(membership?.roleId).toBe(snapshot.ownerRole?._id);
    expect(snapshot.branches).toHaveLength(1);
    expect(branch).toMatchObject({ name: 'Alpha Clinic', isMain: true });
    expect(branch?.deletedAt).toBeUndefined();
    expect(snapshot.dentistRows).toHaveLength(1);
    expect(dentist?.deletedAt).toBeUndefined();
    expect(dentist?.memberId).toBe(membership?._id);
    expect(dentist?.commissionRate).toBe(100);
  });

  test('create seeds default clinic catalog with zero stock quantities', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);
    const result = await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    const snapshot = await t.run(async (ctx) => {
      const treatments = await ctx.db
        .query('treatments')
        .withIndex('by_clinic', (q) => q.eq('clinicId', result.clinicId))
        .collect();
      const allergies = await ctx.db
        .query('allergies')
        .withIndex('by_clinic', (q) => q.eq('clinicId', result.clinicId))
        .collect();
      const prescriptionTemplates = await ctx.db
        .query('prescriptionTemplates')
        .withIndex('by_clinic', (q) => q.eq('clinicId', result.clinicId))
        .collect();
      const prescriptionTemplateMedications = await ctx.db
        .query('prescriptionTemplateMedications')
        .withIndex('by_clinic', (q) =>
          q.eq('clinicId', result.clinicId)
        )
        .collect();
      const stockItems = await ctx.db
        .query('stockItems')
        .withIndex('by_clinic', (q) => q.eq('clinicId', result.clinicId))
        .collect();
      const branchStockRows = await ctx.db
        .query('branchStock')
        .withIndex('by_clinic', (q) => q.eq('clinicId', result.clinicId))
        .collect();

      return {
        treatments,
        allergies,
        prescriptionTemplates,
        prescriptionTemplateMedications,
        stockItems,
        branchStockRows
      };
    });

    expect(snapshot.treatments).toHaveLength(DEFAULT_TREATMENT_COUNT);
    expect(
      snapshot.treatments.filter((treatment) => treatment.scope === 'tooth')
    ).toHaveLength(DEFAULT_TOOTH_TREATMENT_COUNT);
    expect(
      snapshot.treatments.filter((treatment) => treatment.scope === 'full_mouth')
    ).toHaveLength(DEFAULT_FULL_MOUTH_TREATMENT_COUNT);
    expect(
      snapshot.treatments.filter((treatment) => treatment.scope === 'jaw')
    ).toHaveLength(DEFAULT_JAW_TREATMENT_COUNT);
    for (const [name, expectedScope] of Object.entries(
      DEFAULT_TREATMENT_SCOPE_BY_NAME
    )) {
      expect(
        snapshot.treatments.find((treatment) => treatment.name === name)?.scope
      ).toBe(expectedScope);
    }
    expect(snapshot.allergies).toHaveLength(DEFAULT_ALLERGY_COUNT);
    expect(snapshot.prescriptionTemplates).toHaveLength(DEFAULT_MEDICINE_COUNT);
    expect(snapshot.prescriptionTemplateMedications).toHaveLength(
      DEFAULT_MEDICINE_COUNT
    );
    expect(snapshot.stockItems).toHaveLength(DEFAULT_STOCK_ITEM_COUNT);
    expect(snapshot.branchStockRows).toHaveLength(0);

    expect(
      snapshot.treatments.every(
        (treatment) =>
          treatment.isActive &&
          treatment.deletedAt === undefined &&
          treatment.searchText !== undefined &&
          treatment.searchText.length > 0
      )
    ).toBe(true);
    expect(
      snapshot.treatments.find((treatment) => treatment.name === 'تنظيف اسنان')
        ?.scope
    ).toBe('full_mouth');
    expect(
      snapshot.treatments.find((treatment) => treatment.name === 'تركيب تقويم')
        ?.scope
    ).toBe('full_mouth');
    expect(
      snapshot.treatments.find(
        (treatment) => treatment.name === 'حشوة كومبوزيت أمامية صغيرة'
      )?.color
    ).toBe('#E040FB');

    expect(
      snapshot.allergies.filter((allergy) => allergy.dangerLevel === 'danger')
    ).toHaveLength(10);
    expect(
      snapshot.allergies.filter((allergy) => allergy.dangerLevel === 'normal')
    ).toHaveLength(9);
    expect(
      snapshot.allergies.every(
        (allergy) =>
          allergy.searchText !== undefined && allergy.searchText.length > 0
      )
    ).toBe(true);

    expect(
      snapshot.prescriptionTemplates.every(
        (template) =>
          template.deletedAt === undefined &&
          template.searchText !== undefined &&
          template.searchText.length > 0
      )
    ).toBe(true);
    expect(
      snapshot.prescriptionTemplateMedications.every(
        (medication) => medication.sortOrder === 0
      )
    ).toBe(true);

    expect(
      snapshot.stockItems.every(
        (stockItem) =>
          stockItem.isActive &&
          stockItem.deletedAt === undefined &&
          stockItem.searchText !== undefined &&
          stockItem.searchText.length > 0
      )
    ).toBe(true);
    expect(
      snapshot.stockItems.find((stockItem) => stockItem.name === 'فرايز حفر سنية')
        ?.assetValue
    ).toBe(60);
  });

  test('create rejects duplicate slugs', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);
    await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });
    await expectRejectedWithCode(
      () =>
        authed.mutation(api.clinics.create, {
          name: 'Another Clinic',
          slug: 'alpha-clinic'
        }),
      ERROR_CODES.CLINIC_SLUG_TAKEN,
      'create to reject duplicate slugs'
    );
  });

  test('create rejects unverified users', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t, { verified: false });
    await expectRejectedWithCode(
      () =>
        authed.mutation(api.clinics.create, {
          name: 'Alpha Clinic',
          slug: 'alpha-clinic'
        }),
      ERROR_CODES.EMAIL_NOT_VERIFIED,
      'create to reject unverified users'
    );
  });

  test('backfillClinicBranches seeds a default main branch for clinics with zero branches', async () => {
    const t = makeTest();
    const { userId } = await createAuthedUser(t);

    const { emptyClinicId, healthyClinicId } = await t.run(async (ctx) => {
      const ts = Date.now();
      const insertClinic = (name: string, slug: string) =>
        ctx.db.insert('clinics', {
          name,
          slug,
          currency: 'ILS',
          ownerId: userId,
          createdAt: ts,
          updatedAt: ts
        });
      const emptyClinicId = await insertClinic('Legacy Clinic', 'legacy-clinic');
      const healthyClinicId = await insertClinic('Healthy Clinic', 'healthy-clinic');
      await ctx.db.insert('branches', {
        clinicId: healthyClinicId,
        name: 'Existing Branch',
        code: 'EXIST',
        isMain: true,
        createdAt: ts,
        updatedAt: ts
      });
      return { emptyClinicId, healthyClinicId };
    });

    expect(await t.mutation(migrations.backfillClinicBranches, {})).toEqual({
      totalClinics: 2,
      seeded: 1,
      skipped: 1
    });

    const { emptyClinicBranches, healthyClinicBranches } = await t.run(
      async (ctx) => ({
        emptyClinicBranches: await ctx.db
          .query('branches')
          .withIndex('by_clinic', (q) => q.eq('clinicId', emptyClinicId))
          .collect(),
        healthyClinicBranches: await ctx.db
          .query('branches')
          .withIndex('by_clinic', (q) => q.eq('clinicId', healthyClinicId))
          .collect()
      })
    );

    expect(emptyClinicBranches).toHaveLength(1);
    expect(emptyClinicBranches[0]).toMatchObject({
      name: 'Legacy Clinic',
      code: 'MAIN',
      isMain: true
    });
    expect(emptyClinicBranches[0]?.deletedAt).toBeUndefined();
    expect(healthyClinicBranches).toHaveLength(1);
    expect(healthyClinicBranches[0]?.name).toBe('Existing Branch');

    expect(await t.mutation(migrations.backfillClinicBranches, {})).toEqual({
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

    expect(await t.mutation(migrations.backfillOwnerDentists, {})).toEqual({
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

    expect(await t.mutation(migrations.backfillOwnerDentists, {})).toEqual({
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
      const insertUser = (name: string, email: string) =>
        ctx.db.insert('users', { name, email });
      const [
        dentistUserId,
        profiledDentistUserId,
        pendingDentistUserId,
        adminUserId
      ] = await Promise.all([
        insertUser('Dentist No Profile', 'dentist-no-profile@example.com'),
        insertUser('Dentist With Profile', 'dentist-with-profile@example.com'),
        insertUser('Pending Dentist', 'pending-dentist@example.com'),
        insertUser('Admin Member', 'admin-member@example.com')
      ]);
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

    expect(await t.mutation(migrations.backfillDentistRoleProfiles, {})).toEqual({
      totalMembers: 4,
      seeded: 1,
      skippedAlreadyDentist: 1,
      skippedInactiveMember: 1,
      skippedNonDentistRole: 1
    });

    const after = await t.run(async (ctx) => ({
      seededRows: await ctx.db
        .query('dentists')
        .withIndex('by_member', (q) => q.eq('memberId', legacy.dentistMemberId))
        .collect(),
      existingRows: await ctx.db
        .query('dentists')
        .withIndex('by_member', (q) =>
          q.eq('memberId', legacy.profiledDentistMemberId)
        )
        .collect()
    }));

    expect(after.seededRows).toHaveLength(1);
    expect(after.seededRows[0]?.deletedAt).toBeUndefined();
    expect(after.existingRows).toHaveLength(1);

    expect(await t.mutation(migrations.backfillDentistRoleProfiles, {})).toEqual({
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
    const secondClinicId = await insertMemberClinic(
      t,
      userId,
      ownerRoleId,
      'Beta Clinic',
      'beta-clinic'
    );
    const clinics = await authed.query(api.clinics.listForSelection, {
      currentTimestamp: Date.now()
    });
    expect(clinics).toHaveLength(2);
    expect(clinics.find((c) => c.id === created.clinicId)?.isActive).toBe(true);
    expect(clinics.find((c) => c.id === secondClinicId)?.isActive).toBe(false);
  });

  test('getActive returns null when the user has no active clinic', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);
    expect(await authed.query(api.clinics.getActive, {})).toBeNull();
  });

  test('listForSelection returns an empty list for fresh users without a timestamp', async () => {
    const t = makeTest();
    const { authed } = await createAuthedUser(t);
    expect(await authed.query(api.clinics.listForSelection, {})).toEqual([]);
  });

  test('setActive succeeds for a member clinic', async () => {
    const t = makeTest();
    const ownerRoleId = await insertSystemRole(t, 'owner');
    const { userId, authed } = await createAuthedUser(t);
    await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });
    const secondClinicId = await insertMemberClinic(
      t,
      userId,
      ownerRoleId,
      'Beta Clinic',
      'beta-clinic'
    );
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
    const foreignClinicId = await t.run(async (ctx) =>
      ctx.db.insert('clinics', {
        name: 'Foreign Clinic',
        slug: 'foreign-clinic',
        currency: 'ILS',
        ownerId: userId,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );
    await expectRejectedWithCode(
      () => authed.mutation(api.clinics.setActive, { clinicId: foreignClinicId }),
      ERROR_CODES.NOT_A_CLINIC_MEMBER,
      'setActive to reject non-members'
    );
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
      await ctx.db.patch(memberUserId, { activeClinicId: created.clinicId });
      return createdMemberId;
    });
    await ownerAuthed.mutation(api.clinicMembers.remove, {
      clinicId: created.clinicId,
      memberId
    });
    const snapshot = await t.run(async (ctx) => ({
      removedUser: await ctx.db.get(memberUserId),
      removedMembership: await ctx.db.get(memberId),
      ownerUser: await ctx.db.get(ownerUserId),
      ownerRole: await ctx.db.get(ownerRoleId)
    }));
    expect(snapshot.removedMembership?.deletedAt).toBeTypeOf('number');
    expect(snapshot.removedUser?.activeClinicId).toBeUndefined();
    expect(snapshot.ownerUser?.activeClinicId).toBe(created.clinicId);
    expect(snapshot.ownerRole?.name).toBe('owner');
  });
});
