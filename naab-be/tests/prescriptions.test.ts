import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  PERMISSIONS,
  SYSTEM_ROLES,
  type SystemRole
} from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest,
  type AuthedUser
} from './helpers';
import { listRolePermissionNames } from '../convex/model/authz/rolePermissions';

type TestHandle = ReturnType<typeof makeTest>;

interface ClinicMemberFixture {
  user: AuthedUser;
  memberId: Id<'clinicMembers'>;
  dentistId: Id<'dentists'> | null;
}

async function expectRolePermissions(
  t: TestHandle,
  roleName: SystemRole,
  permissions: string[]
): Promise<void> {
  const roleId = await getSystemRoleId(t, roleName);
  const rolePermissions = await t.run(
    async (ctx) => await listRolePermissionNames(ctx, roleId)
  );

  for (const permission of permissions) {
    expect(rolePermissions).toContain(permission);
  }
}

async function addClinicMember(
  t: TestHandle,
  clinicId: Id<'clinics'>,
  roleName: SystemRole,
  withDentist: boolean
): Promise<ClinicMemberFixture> {
  const user = await createAuthedUser(t, {
    email: `${roleName}-${Math.random().toString(36).slice(2)}@example.com`,
    name: `${roleName} member`
  });
  const roleId = await getSystemRoleId(t, roleName);
  const member = await t.run(async (ctx) => {
    const timestamp = Date.now();
    const memberId = await ctx.db.insert('clinicMembers', {
      userId: user.userId,
      clinicId,
      roleId,
      status: 'active',
      joinedAt: timestamp
    });
    await ctx.db.patch(user.userId, { activeClinicId: clinicId });
    const dentistId = withDentist
      ? await ctx.db.insert('dentists', {
          memberId,
          color: '#123456',
          commissionRate: 0,
          createdAt: timestamp,
          updatedAt: timestamp
        })
      : null;

    return { memberId, dentistId };
  });

  return {
    user,
    memberId: member.memberId,
    dentistId: member.dentistId
  };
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

    try {
      await dentist.user.authed.mutation(api.prescriptions.create, {
        clinicId,
        patientId: patient.id,
        dentistId: otherDentist.dentistId!,
        medications: [{ name: 'Ibuprofen' }]
      });
      throw new Error('expected other-dentist prescription create to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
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
    expect(prescription.id).toBe(prescription.prescriptionId);
    expect(prescription.medications).toHaveLength(1);
    expect(prescription.medications[0]?.id).toEqual(expect.any(String));

    const updatedPrescription = await owner.authed.mutation(
      api.prescriptions.update,
      {
        clinicId,
        prescriptionId: prescription.prescriptionId,
        medications: [{ name: 'Amoxicillin' }, { name: 'Ibuprofen' }]
      }
    );
    expect(updatedPrescription.id).toBe(prescription.prescriptionId);
    expect(updatedPrescription.medications.map((item) => item.drugName)).toEqual(
      ['Amoxicillin', 'Ibuprofen']
    );
    expect(
      new Set(updatedPrescription.medications.map((item) => item.id)).size
    ).toBe(2);

    for (const write of [
      () =>
        receptionist.user.authed.mutation(api.prescriptions.update, {
          clinicId,
          prescriptionId: prescription.prescriptionId,
          clinicalDiagnosis: 'Updated diagnosis'
        }),
      () =>
        receptionist.user.authed.mutation(api.prescriptions.issue, {
          clinicId,
          prescriptionId: prescription.prescriptionId
        }),
      () =>
        receptionist.user.authed.mutation(api.prescriptions.remove, {
          clinicId,
          prescriptionId: prescription.prescriptionId
        })
    ]) {
      try {
        await write();
        throw new Error('expected read-only prescription access to be rejected');
      } catch (error) {
        expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
      }
    }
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
      {
        name: 'Beta Clinic',
        slug: 'beta-clinic'
      }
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
      const timestamp = Date.now();

      return await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#654321',
        commissionRate: 0,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    });

    try {
      await owner.authed.mutation(api.prescriptions.create, {
        clinicId,
        patientId: patient.id,
        dentistId: otherDentistId,
        medications: [{ name: 'Paracetamol' }]
      });
      throw new Error('expected cross-clinic dentist assignment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.DENTIST_NOT_FOUND);
    }
  });
});
