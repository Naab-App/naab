import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest
} from './helpers';

describe('invitations — invite', () => {
  test('owner invites an existing user as admin; creates a pending row', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    const result = await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    const membership = await t.run(
      async (ctx) => await ctx.db.get(result.memberId)
    );
    expect(result.status).toBe('pending');
    expect(result.userId).toBe(invitee.userId);
    expect(result.user?.email).toBe('invitee@example.com');
    expect(membership?.status).toBe('pending');
    expect(membership?.userId).toBe(invitee.userId);
    expect(membership?.invitedBy).toBe(owner.userId);
    expect(membership?.invitedAt).toBeTypeOf('number');
    expect(membership?.acceptedAt).toBeUndefined();
    expect(membership?.deletedAt).toBeUndefined();
  });

  test('email is normalized before lookup (case + whitespace)', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    const result = await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: '  Invitee@Example.COM  ',
      roleId: adminRoleId
    });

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

    const result = await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'dentist@example.com',
      roleId: dentistRoleId
    });

    const snapshot = await t.run(async (ctx) => {
      const dentists = await ctx.db
        .query('dentists')
        .withIndex('by_member', (q) => q.eq('memberId', result.memberId))
        .collect();

      return { dentists };
    });
    const members = await owner.authed.query(api.clinicMembers.list, {
      clinicId
    });
    const inviteeRow = members.find(
      (member) => member.user?.email === 'dentist@example.com'
    );

    expect(snapshot.dentists).toHaveLength(1);
    expect(snapshot.dentists[0]?.commissionRate).toBe(0);
    expect(result.dentistId).toBe(snapshot.dentists[0]?._id);
    expect(result.commissionRate).toBe(0);
    expect(inviteeRow?.status).toBe('pending');
    expect(inviteeRow?.dentistId).toBe(snapshot.dentists[0]?._id);
    expect(inviteeRow?.commissionRate).toBe(0);
  });

  test('rejects USER_NOT_FOUND when no user has that email', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    try {
      await owner.authed.mutation(api.clinicMembers.invite, {
        clinicId,
        email: 'nobody@example.com',
        roleId: adminRoleId
      });
      throw new Error('expected invite to reject unknown email');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.USER_NOT_FOUND);
    }
  });

  test('rejects CANNOT_INVITE_AS_OWNER when inviting with owner role', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const ownerRoleId = await getSystemRoleId(t, SYSTEM_ROLES.OWNER);

    try {
      await owner.authed.mutation(api.clinicMembers.invite, {
        clinicId,
        email: 'invitee@example.com',
        roleId: ownerRoleId
      });
      throw new Error('expected invite to reject owner role');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.CANNOT_INVITE_AS_OWNER);
    }
  });

  test('rejects CANNOT_INVITE_SELF when inviting yourself', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    try {
      await owner.authed.mutation(api.clinicMembers.invite, {
        clinicId,
        email: 'owner@example.com',
        roleId: adminRoleId
      });
      throw new Error('expected invite to reject self-invite');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.CANNOT_INVITE_SELF);
    }
  });

  test('rejects ALREADY_A_CLINIC_MEMBER when target is already active', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await t.run(async (ctx) => {
      await ctx.db.insert('clinicMembers', {
        userId: invitee.userId,
        clinicId,
        roleId: adminRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await owner.authed.mutation(api.clinicMembers.invite, {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      });
      throw new Error('expected invite to reject existing active member');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ALREADY_A_CLINIC_MEMBER);
    }
  });

  test('rejects ALREADY_INVITED_TO_CLINIC on double-invite', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    try {
      await owner.authed.mutation(api.clinicMembers.invite, {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      });
      throw new Error('expected invite to reject double-invite');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ALREADY_INVITED_TO_CLINIC);
    }
  });

  test('rejects INSUFFICIENT_PERMISSIONS when inviter lacks STAFF_INVITE', async () => {
    const t = makeTest();
    const { clinicId } = await bootstrapClinic(t);
    const dentist = await createAuthedUser(t, {
      email: 'dentist@example.com',
      name: 'Dentist'
    });
    await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const dentistRoleId = await getSystemRoleId(t, SYSTEM_ROLES.DENTIST);
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await t.run(async (ctx) => {
      await ctx.db.insert('clinicMembers', {
        userId: dentist.userId,
        clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    try {
      await dentist.authed.mutation(api.clinicMembers.invite, {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      });
      throw new Error('expected invite to reject insufficient permissions');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
  });
});

describe('invitations — accept / reject', () => {
  test('invitee accepts a pending invite; row flips to active', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    const { memberId } = await owner.authed.mutation(
      api.clinicMembers.invite,
      {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      }
    );

    const result = await invitee.authed.mutation(api.invitations.accept, {
      clinicId
    });

    expect(result.memberId).toBe(memberId);
    const membership = await t.run(async (ctx) => await ctx.db.get(memberId));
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

    try {
      await stranger.authed.mutation(api.invitations.accept, { clinicId });
      throw new Error('expected accept to reject non-invitees');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVITATION_NOT_FOUND);
    }
  });

  test('accept fails with INVITATION_NOT_PENDING on a second accept', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });
    await invitee.authed.mutation(api.invitations.accept, { clinicId });

    try {
      await invitee.authed.mutation(api.invitations.accept, { clinicId });
      throw new Error('expected second accept to reject');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVITATION_NOT_PENDING);
    }
  });

  test('invitee rejects a pending invite; row is soft-deleted', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    const { memberId } = await owner.authed.mutation(
      api.clinicMembers.invite,
      {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      }
    );

    await invitee.authed.mutation(api.invitations.reject, { clinicId });

    const membership = await t.run(async (ctx) => await ctx.db.get(memberId));
    expect(membership?.deletedAt).toBeTypeOf('number');
    const reInvite = await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });
    expect(reInvite.memberId).not.toBe(memberId);
  });
});

describe('invitations — cancel', () => {
  test('owner cancels a pending invite', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    const { memberId } = await owner.authed.mutation(
      api.clinicMembers.invite,
      {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      }
    );

    await owner.authed.mutation(api.clinicMembers.cancelInvite, {
      clinicId,
      memberId
    });

    const membership = await t.run(async (ctx) => await ctx.db.get(memberId));
    expect(membership?.deletedAt).toBeTypeOf('number');
  });

  test('cancel fails with INVITATION_NOT_PENDING on an active member', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    const { memberId } = await owner.authed.mutation(
      api.clinicMembers.invite,
      {
        clinicId,
        email: 'invitee@example.com',
        roleId: adminRoleId
      }
    );
    await invitee.authed.mutation(api.invitations.accept, { clinicId });

    try {
      await owner.authed.mutation(api.clinicMembers.cancelInvite, {
        clinicId,
        memberId
      });
      throw new Error('expected cancel to reject already-active member');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INVITATION_NOT_PENDING);
    }
  });
});

describe('invitations — centralized pending gate', () => {
  test('pending member is blocked from clinic-scoped queries with NOT_A_CLINIC_MEMBER', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    try {
      await invitee.authed.query(api.clinics.get, { clinicId });
      throw new Error('expected pending member to be blocked from clinics.get');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }

    try {
      await invitee.authed.query(api.clinicMembers.list, { clinicId });
      throw new Error(
        'expected pending member to be blocked from clinicMembers.list'
      );
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }
  });

  test('pending member cannot setActive on the clinic they were invited to', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    try {
      await invitee.authed.mutation(api.clinics.setActive, { clinicId });
      throw new Error('expected setActive to reject pending invitee');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.NOT_A_CLINIC_MEMBER);
    }
  });

  test('after accepting, the invitee can access clinic-scoped queries', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });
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
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    const list = await invitee.authed.query(api.clinics.listForSelection, {
      currentTimestamp: Date.now()
    });
    const entry = list.find((clinic) => clinic.id === clinicId);

    expect(entry).toBeDefined();
    expect(entry?.status).toBe('pending');
    expect(entry?.isActive).toBe(false);
  });

  test('invitations.listMine returns only pending invites with inviter details', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const invitee = await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    const invites = await invitee.authed.query(api.invitations.listMine, {});
    expect(invites).toHaveLength(1);
    expect(invites[0]?.clinic.id).toBe(clinicId);
    expect(invites[0]?.role).toBe(SYSTEM_ROLES.ADMIN);
    expect(invites[0]?.invitedBy?.email).toBe('owner@example.com');

    await invitee.authed.mutation(api.invitations.accept, { clinicId });
    const afterAccept = await invitee.authed.query(api.invitations.listMine, {});
    expect(afterAccept).toHaveLength(0);
  });

  test('clinicMembers.list includes both active and pending members with correct status', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await createAuthedUser(t, {
      email: 'invitee@example.com',
      name: 'Invitee'
    });
    const adminRoleId = await getSystemRoleId(t, SYSTEM_ROLES.ADMIN);

    await owner.authed.mutation(api.clinicMembers.invite, {
      clinicId,
      email: 'invitee@example.com',
      roleId: adminRoleId
    });

    const members = await owner.authed.query(api.clinicMembers.list, {
      clinicId
    });

    const ownerRow = members.find(
      (member) => member.user?.email === 'owner@example.com'
    );
    const inviteeRow = members.find(
      (member) => member.user?.email === 'invitee@example.com'
    );

    expect(ownerRow?.status).toBe('active');
    expect(inviteeRow?.status).toBe('pending');
    expect(inviteeRow?.invitedBy).not.toBeNull();
    expect(inviteeRow?.acceptedAt).toBeNull();
  });
});
