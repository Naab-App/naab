import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import { updateClinicProfile, updateCurrentUser } from '../convex/settings';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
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
    expect(updated).toMatchObject({
      name: 'Dr Owner',
      image: 'https://s3.test/clinics/demo/avatar/file.png'
    });

    await owner.authed.mutation(updateCurrentUser, { image: null });
    const currentUser = await owner.authed.query(api.users.getCurrentUser, {});
    expect(currentUser).toMatchObject({ name: 'Dr Owner' });
    expect(currentUser?.image).toBeUndefined();
  });

  test('uses the updated account name for staff and dentist displays', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await t.run((ctx) =>
      ctx.db.patch(owner.userId, {
        firstName: 'Old',
        lastName: 'Owner',
        name: 'Old Owner'
      })
    );

    const updated = await owner.authed.mutation(updateCurrentUser, {
      name: '  Dr Updated Owner  '
    });
    expect(updated).toMatchObject({
      name: 'Dr Updated Owner',
      firstName: 'Dr Updated',
      lastName: 'Owner'
    });

    const [staff, dentists] = await Promise.all([
      owner.authed.query(api.clinicMembers.list, { clinicId }),
      owner.authed.query(api.dentists.summary, { clinicId })
    ]);
    expect(staff.find((m) => m.userId === owner.userId)?.user?.name).toBe(
      'Dr Updated Owner'
    );
    expect(
      dentists.data.find((d) => d.userId === owner.userId)?.user.name
    ).toBe('Dr Updated Owner');
  });

  test('rejects an invalid profile name with an app error code', async () => {
    const { owner } = await bootstrapClinic(makeTest());
    await expectRejectedWithCode(
      owner.authed.mutation(updateCurrentUser, { name: ' ' }),
      ERROR_CODES.NAME_LENGTH_INVALID
    );
  });

  test('rejects a profile image URL that is not served from the configured public object base', async () => {
    const { owner } = await bootstrapClinic(makeTest());
    await expectRejectedWithCode(
      owner.authed.mutation(updateCurrentUser, {
        image: 'https://cdn.example.com/avatar.png'
      }),
      ERROR_CODES.INTERNAL
    );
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
    expect(updated).toMatchObject({
      name: 'Beta Clinic',
      logo: 'https://s3.test/clinics/demo/logo.png'
    });

    const clinic = await owner.authed.query(api.clinics.get, { clinicId });
    expect(clinic).toMatchObject({
      name: 'Beta Clinic',
      logo: 'https://s3.test/clinics/demo/logo.png'
    });
  });

  test('non-owner cannot update clinic profile', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const admin = await createAuthedUser(t, {
      email: 'admin@example.com',
      name: 'Admin User'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await t.run((ctx) =>
      ctx.db.insert('clinicMembers', {
        userId: admin.userId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: Date.now()
      })
    );

    await expectRejectedWithCode(
      admin.authed.mutation(updateClinicProfile, {
        clinicId,
        name: 'Unauthorized Rename'
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });

  test('rejects an invalid clinic name with an app error code', async () => {
    const { owner, clinicId } = await bootstrapClinic(makeTest());
    await expectRejectedWithCode(
      owner.authed.mutation(updateClinicProfile, {
        clinicId,
        name: 'x'
      }),
      ERROR_CODES.NAME_LENGTH_INVALID
    );
  });
});
