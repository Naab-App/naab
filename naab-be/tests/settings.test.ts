import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import { updateClinicProfile, updateCurrentUser } from '../convex/settings';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest
} from './helpers';

describe('settings — updateCurrentUser', () => {
  test('updates and clears the authenticated user profile fields', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const updated = await owner.authed.mutation(updateCurrentUser, {
      image: 'https://s3.test/clinics/demo/avatar/file.png',
      name: '  Dr Owner  '
    });

    expect(updated.name).toBe('Dr Owner');
    expect(updated.image).toBe('https://s3.test/clinics/demo/avatar/file.png');

    await owner.authed.mutation(updateCurrentUser, {
      image: null
    });

    const currentUser = await owner.authed.query(api.users.getCurrentUser, {});

    expect(currentUser?.name).toBe('Dr Owner');
    expect(currentUser?.image).toBeUndefined();
  });

  test('uses the updated account name for staff and dentist displays', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await t.run(async (ctx) => {
      await ctx.db.patch(owner.userId, {
        firstName: 'Old',
        lastName: 'Owner',
        name: 'Old Owner'
      });
    });

    const updated = await owner.authed.mutation(updateCurrentUser, {
      name: '  Dr Updated Owner  '
    });
    expect(updated.name).toBe('Dr Updated Owner');
    expect(updated.firstName).toBe('Dr Updated');
    expect(updated.lastName).toBe('Owner');

    const staff = await owner.authed.query(api.clinicMembers.list, {
      clinicId
    });
    const ownerStaff = staff.find((member) => member.userId === owner.userId);
    expect(ownerStaff?.user?.name).toBe('Dr Updated Owner');

    const dentists = await owner.authed.query(api.dentists.summary, {
      clinicId
    });
    const ownerDentist = dentists.data.find(
      (dentist) => dentist.userId === owner.userId
    );
    expect(ownerDentist?.user.name).toBe('Dr Updated Owner');
  });

  test('rejects an invalid profile name with an app error code', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(updateCurrentUser, {
        name: ' '
      });
      throw new Error('expected invalid user name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.NAME_LENGTH_INVALID);
    }
  });

  test('rejects a profile image URL that is not served from the configured public object base', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(updateCurrentUser, {
        image: 'https://cdn.example.com/avatar.png'
      });
      throw new Error('expected non-S3 image URL to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INTERNAL);
    }
  });
});

describe('settings — updateClinicProfile', () => {
  test('owner updates clinic name and logo', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const updated = await owner.authed.mutation(updateClinicProfile, {
      clinicId,
      logo: 'https://s3.test/clinics/demo/logo.png',
      name: '  Beta Clinic  '
    });

    expect(updated.name).toBe('Beta Clinic');
    expect(updated.logo).toBe('https://s3.test/clinics/demo/logo.png');

    const clinic = await owner.authed.query(api.clinics.get, { clinicId });

    expect(clinic.name).toBe('Beta Clinic');
    expect(clinic.logo).toBe('https://s3.test/clinics/demo/logo.png');
  });

  test('non-owner cannot update clinic profile', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const admin = await createAuthedUser(t, {
      email: 'admin@example.com',
      name: 'Admin User'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await t.run(async (ctx) => {
      await ctx.db.insert('clinicMembers', {
        userId: admin.userId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await admin.authed.mutation(updateClinicProfile, {
        clinicId,
        name: 'Unauthorized Rename'
      });
      throw new Error('expected clinic update to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
  });

  test('rejects an invalid clinic name with an app error code', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(updateClinicProfile, {
        clinicId,
        name: 'x'
      });
      throw new Error('expected invalid clinic name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.NAME_LENGTH_INVALID);
    }
  });
});
