import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

const INVITEE_EMAIL = 'invitee@example.com';

async function createInvitee(t: T, email = INVITEE_EMAIL) {
  return createAuthedUser(t, { email, name: 'Invitee' });
}

async function getMember(t: T, memberId: Id<'clinicMembers'>) {
  return t.run((ctx) => ctx.db.get(memberId));
}

async function insertActiveMember(
  t: T,
  userId: Id<'users'>,
  clinicId: Id<'clinics'>,
  roleId: Id<'roles'>
) {
  await t.run((ctx) =>
    ctx.db.insert('clinicMembers', {
      userId,
      clinicId,
      roleId,
      status: 'active',
      joinedAt: Date.now()
    })
  );
}

async function setupClinicInvite(t: T) {
  const { owner, clinicId } = await bootstrapClinic(t);
  const invitee = await createInvitee(t);
  const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);
  return { owner, clinicId, invitee, adminRoleId };
}

async function invite(
  owner: Owner,
  clinicId: Id<'clinics'>,
  email: string,
  roleId: Id<'roles'>
) {
  return owner.authed.mutation(api.clinicMembers.invite, {
    clinicId,
    email,
    roleId
  });
}

describe('invitations — invite', () => {
  test('owner invites an existing user as admin; creates a pending row', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    const result = await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    const membership = await getMember(t, result.memberId);

    expect(result).toMatchObject({
      status: 'pending',
      userId: invitee.userId,
      user: { email: INVITEE_EMAIL }
    });
    expect(membership).toMatchObject({
      status: 'pending',
      userId: invitee.userId,
      invitedBy: owner.userId
    });
    expect(membership?.invitedAt).toBeTypeOf('number');
    expect(membership?.acceptedAt).toBeUndefined();
    expect(membership?.deletedAt).toBeUndefined();
  });

  test('email is normalized before lookup (case + whitespace)', async () => {
    const t = makeTest();
    const { owner, clinicId, adminRoleId } = await setupClinicInvite(t);
    const result = await invite(
      owner,
      clinicId,
      '  Invitee@Example.COM  ',
      adminRoleId
    );
    expect(result.memberId).toBeDefined();
  });

  test('inviting a dentist seeds a pending dentist profile with default commission', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Invited Dentist'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);
    const result = await invite(
      owner,
      clinicId,
      'dentist@example.com',
      dentistRoleId
    );

    const dentists = await t.run((ctx) =>
      ctx.db
        .query('dentists')
        .withIndex('by_member', (q) => q.eq('memberId', result.memberId))
        .collect()
    );
    const inviteeRow = (
      await owner.authed.query(api.clinicMembers.list, { clinicId })
    ).find((member) => member.user?.email === 'dentist@example.com');

    expect(dentists).toHaveLength(1);
    expect(dentists[0]?.commissionRate).toBe(0);
    expect(result).toMatchObject({
      dentistId: dentists[0]?._id,
      commissionRate: 0
    });
    expect(inviteeRow).toMatchObject({
      status: 'pending',
      dentistId: dentists[0]?._id,
      commissionRate: 0
    });
  });

  test('rejects USER_NOT_FOUND when no user has that email', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);
    await expectRejectedWithCode(
      () => invite(owner, clinicId, 'nobody@example.com', adminRoleId),
      ERROR_CODES.USER_NOT_FOUND
    );
  });

  test('rejects CANNOT_INVITE_AS_OWNER when inviting with owner role', async () => {
    const t = makeTest();
    const { owner, clinicId } = await setupClinicInvite(t);
    const ownerRoleId = await getSystemRoleId(t, SYSTEM_ROLES.OWNER);
    await expectRejectedWithCode(
      () => invite(owner, clinicId, INVITEE_EMAIL, ownerRoleId),
      ERROR_CODES.CANNOT_INVITE_AS_OWNER
    );
  });

  test('rejects CANNOT_INVITE_SELF when inviting yourself', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);
    await expectRejectedWithCode(
      () => invite(owner, clinicId, 'owner@example.com', adminRoleId),
      ERROR_CODES.CANNOT_INVITE_SELF
    );
  });

  test('rejects ALREADY_A_CLINIC_MEMBER when target is already active', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await insertActiveMember(t, invitee.userId, clinicId, adminRoleId);
    await expectRejectedWithCode(
      () => invite(owner, clinicId, INVITEE_EMAIL, adminRoleId),
      ERROR_CODES.ALREADY_A_CLINIC_MEMBER
    );
  });

  test('rejects ALREADY_INVITED_TO_CLINIC on double-invite', async () => {
    const t = makeTest();
    const { owner, clinicId, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await expectRejectedWithCode(
      () => invite(owner, clinicId, INVITEE_EMAIL, adminRoleId),
      ERROR_CODES.ALREADY_INVITED_TO_CLINIC
    );
  });

  test('rejects INSUFFICIENT_PERMISSIONS when inviter lacks STAFF_INVITE', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const dentist = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    await createInvitee(t);
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);
    await insertActiveMember(t, dentist.userId, clinicId, dentistRoleId);
    await expectRejectedWithCode(
      () =>
        dentist.authed.mutation(api.clinicMembers.invite, {
          clinicId,
          email: INVITEE_EMAIL,
          roleId: adminRoleId
        }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });
});

describe('invitations — accept / reject', () => {
  test('invitee accepts a pending invite; row flips to active', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    const { memberId } = await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    const result = await invitee.authed.mutation(api.invitations.accept, {
      clinicId
    });

    expect(result.memberId).toBe(memberId);
    const membership = await getMember(t, memberId);
    expect(membership?.status).toBe('active');
    expect(membership?.acceptedAt).toBeTypeOf('number');
  });

  test('accept fails with INVITATION_NOT_FOUND when there is no membership', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const stranger = await createAuthedUser(t, {
      email: 'stranger@example.com',
      name: 'Stranger'
    });
    await expectRejectedWithCode(
      () => stranger.authed.mutation(api.invitations.accept, { clinicId }),
      ERROR_CODES.INVITATION_NOT_FOUND
    );
  });

  test('accept fails with INVITATION_NOT_PENDING on a second accept', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await invitee.authed.mutation(api.invitations.accept, { clinicId });
    await expectRejectedWithCode(
      () => invitee.authed.mutation(api.invitations.accept, { clinicId }),
      ERROR_CODES.INVITATION_NOT_PENDING
    );
  });

  test('invitee rejects a pending invite; row is soft-deleted', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    const { memberId } = await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await invitee.authed.mutation(api.invitations.reject, { clinicId });

    expect((await getMember(t, memberId))?.deletedAt).toBeTypeOf('number');
    const reInvite = await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    expect(reInvite.memberId).not.toBe(memberId);
  });
});

describe('invitations — cancel', () => {
  test('owner cancels a pending invite', async () => {
    const t = makeTest();
    const { owner, clinicId, adminRoleId } = await setupClinicInvite(t);
    const { memberId } = await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await owner.authed.mutation(api.clinicMembers.cancelInvite, {
      clinicId,
      memberId
    });
    expect((await getMember(t, memberId))?.deletedAt).toBeTypeOf('number');
  });

  test('cancel fails with INVITATION_NOT_PENDING on an active member', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    const { memberId } = await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await invitee.authed.mutation(api.invitations.accept, { clinicId });
    await expectRejectedWithCode(
      () =>
        owner.authed.mutation(api.clinicMembers.cancelInvite, {
          clinicId,
          memberId
        }),
      ERROR_CODES.INVITATION_NOT_PENDING
    );
  });
});

describe('invitations — centralized pending gate', () => {
  test('pending member is blocked from clinic-scoped queries with NOT_A_CLINIC_MEMBER', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);

    for (const run of [
      () => invitee.authed.query(api.clinics.get, { clinicId }),
      () => invitee.authed.query(api.clinicMembers.list, { clinicId })
    ]) {
      await expectRejectedWithCode(run, ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }
  });

  test('pending member cannot setActive on the clinic they were invited to', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await expectRejectedWithCode(
      () => invitee.authed.mutation(api.clinics.setActive, { clinicId }),
      ERROR_CODES.NOT_A_CLINIC_MEMBER
    );
  });

  test('after accepting, the invitee can access clinic-scoped queries', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);
    await invitee.authed.mutation(api.invitations.accept, { clinicId });

    const ctx = await invitee.authed.query(api.clinicMembers.getContext, {
      clinicId
    });
    expect(ctx.role).toBe(SYSTEM_ROLES.ADMIN);
    expect(ctx.permissions.length).toBeGreaterThan(0);
  });
});

describe('invitations — listings', () => {
  test('listForSelection surfaces pending invites with status="pending"', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);

    const entry = (
      await invitee.authed.query(api.clinics.listForSelection, {
        currentTimestamp: Date.now()
      })
    ).find((clinic) => clinic.id === clinicId);

    expect(entry).toMatchObject({ status: 'pending', isActive: false });
  });

  test('invitations.listMine returns only pending invites with inviter details', async () => {
    const t = makeTest();
    const { owner, clinicId, invitee, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);

    const invites = await invitee.authed.query(api.invitations.listMine, {});
    expect(invites).toHaveLength(1);
    expect(invites[0]).toMatchObject({
      clinic: { id: clinicId },
      role: SYSTEM_ROLES.ADMIN,
      invitedBy: { email: 'owner@example.com' }
    });

    await invitee.authed.mutation(api.invitations.accept, { clinicId });
    expect(await invitee.authed.query(api.invitations.listMine, {})).toHaveLength(
      0
    );
  });

  test('clinicMembers.list includes both active and pending members with correct status', async () => {
    const t = makeTest();
    const { owner, clinicId, adminRoleId } = await setupClinicInvite(t);
    await invite(owner, clinicId, INVITEE_EMAIL, adminRoleId);

    const members = await owner.authed.query(api.clinicMembers.list, { clinicId });
    const ownerRow = members.find(
      (member) => member.user?.email === 'owner@example.com'
    );
    const inviteeRow = members.find(
      (member) => member.user?.email === INVITEE_EMAIL
    );

    expect(ownerRow?.status).toBe('active');
    expect(inviteeRow?.status).toBe('pending');
    expect(inviteeRow?.invitedBy).not.toBeNull();
    expect(inviteeRow?.acceptedAt).toBeNull();
  });
});
