import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  PERMISSIONS,
  SYSTEM_ROLES,
  type SystemRole
} from '../convex/lib/rbac/constants';
import { listRolePermissionNames } from '../convex/model/authz/rolePermissions';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type AuthedUser = Awaited<ReturnType<typeof createAuthedUser>>;

interface ClinicMemberFixture {
  user: AuthedUser;
  memberId: Id<'clinicMembers'>;
  dentistId: Id<'dentists'> | null;
}

async function expectRolePermissions(
  t: T,
  roleName: SystemRole,
  permissions: string[]
): Promise<void> {
  const roleId = await getSystemRoleId(t, roleName);
  const rolePermissions = await t.run(async (ctx) =>
    listRolePermissionNames(ctx, roleId)
  );
  expect(rolePermissions).toEqual(expect.arrayContaining(permissions));
}

async function addClinicMember(
  t: T,
  clinicId: Id<'clinics'>,
  roleName: SystemRole,
  withDentist: boolean
): Promise<ClinicMemberFixture> {
  const user = await createAuthedUser(t, {
    email: `${roleName}-${Math.random().toString(36).slice(2)}@example.com`,
    name: `${roleName} member`
  });
  const roleId = await getSystemRoleId(t, roleName);
  const { memberId, dentistId } = await t.run(async (ctx) => {
    const ts = Date.now();
    const memberId = await ctx.db.insert('clinicMembers', {
      userId: user.userId,
      clinicId,
      roleId,
      status: 'active',
      joinedAt: ts
    });
    await ctx.db.patch(user.userId, { activeClinicId: clinicId });
    const dentistId = withDentist
      ? await ctx.db.insert('dentists', {
          memberId,
          color: '#123456',
          commissionRate: 0,
          createdAt: ts,
          updatedAt: ts
        })
      : null;

    return { memberId, dentistId };
  });

  return { user, memberId, dentistId };
}

describe('prescriptions — dentist-scoped permissions', () => {
  test('dentist cannot create prescriptions for another dentist with only own create permission', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Prescription Patient'
    });
    const dentist = await addClinicMember(t, clinicId, SYSTEM_ROLES.DENTIST, true);
    const otherDentist = await addClinicMember(
      t,
      clinicId,
      SYSTEM_ROLES.DENTIST,
      true
    );
    await expectRolePermissions(t, SYSTEM_ROLES.DENTIST, [
      PERMISSIONS.MY_PRESCRIPTIONS_CREATE
    ]);

    await expectRejectedWithCode(
      dentist.user.authed.mutation(api.prescriptions.create, {
        clinicId,
        patientId: patient.id,
        dentistId: otherDentist.dentistId!,
        medications: [{ name: 'Ibuprofen' }]
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });

  test('other prescription read permission does not allow writes', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Read Only Patient'
    });
    const dentist = await addClinicMember(t, clinicId, SYSTEM_ROLES.DENTIST, true);
    const receptionist = await addClinicMember(
      t,
      clinicId,
      SYSTEM_ROLES.RECEPTIONIST,
      false
    );
    await expectRolePermissions(t, SYSTEM_ROLES.RECEPTIONIST, [
      PERMISSIONS.OTHER_PRESCRIPTIONS_READ
    ]);
    const prescription = await owner.authed.mutation(api.prescriptions.create, {
      clinicId,
      patientId: patient.id,
      dentistId: dentist.dentistId!,
      medications: [{ name: 'Amoxicillin' }]
    });
    expect(prescription).toMatchObject({
      id: prescription.prescriptionId,
      medications: [expect.objectContaining({ id: expect.any(String) })]
    });

    const updated = await owner.authed.mutation(api.prescriptions.update, {
      clinicId,
      prescriptionId: prescription.prescriptionId,
      medications: [{ name: 'Amoxicillin' }, { name: 'Ibuprofen' }]
    });
    expect(updated.id).toBe(prescription.prescriptionId);
    expect(updated.medications.map((item) => item.drugName)).toEqual([
      'Amoxicillin',
      'Ibuprofen'
    ]);
    expect(new Set(updated.medications.map((item) => item.id)).size).toBe(2);

    await expectRejectedWithCode(
      receptionist.user.authed.mutation(api.prescriptions.update, {
        clinicId,
        prescriptionId: prescription.prescriptionId,
        clinicalDiagnosis: 'Updated diagnosis'
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
    await expectRejectedWithCode(
      receptionist.user.authed.mutation(api.prescriptions.remove, {
        clinicId,
        prescriptionId: prescription.prescriptionId
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });

  test('clinic owner cannot create prescription with another clinic dentist', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Cross Clinic Patient'
    });
    const otherOwner = await createAuthedUser(t, {
      email: 'other-owner@example.com',
      name: 'Other Owner'
    });
    const { clinicId: otherClinicId } = await otherOwner.authed.mutation(
      api.clinics.create,
      { name: 'Beta Clinic', slug: 'beta-clinic' }
    );
    const otherDentistId = await t.run(async (ctx) => {
      const member = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', otherOwner.userId).eq('clinicId', otherClinicId)
        )
        .unique();
      if (!member) {
        throw new Error('other owner member missing');
      }
      const ts = Date.now();

      return ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#654321',
        commissionRate: 0,
        createdAt: ts,
        updatedAt: ts
      });
    });

    await expectRejectedWithCode(
      owner.authed.mutation(api.prescriptions.create, {
        clinicId,
        patientId: patient.id,
        dentistId: otherDentistId,
        medications: [{ name: 'Paracetamol' }]
      }),
      ERROR_CODES.DENTIST_NOT_FOUND
    );
  });
});
