import { ConvexError } from 'convex/values';
import { convexTest } from 'convex-test';
import { expect } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import schema from '../convex/schema';

const modules = import.meta.glob('../convex/**/*.*s');

type T = ReturnType<typeof convexTest>;
type Authed = ReturnType<T['withIdentity']>;

export function makeTest(): T {
  return convexTest({ schema, modules });
}

export function expectAppErrorCode(error: unknown, code: string): void {
  expect(error).toBeInstanceOf(ConvexError);
  const rawData = (error as ConvexError<string | { code?: string }>).data;
  const dataCode =
    typeof rawData === 'string'
      ? ((JSON.parse(rawData) as { code?: string }).code ?? undefined)
      : rawData?.code;
  expect(dataCode).toBe(code);
}

interface CreateAuthedUserOptions {
  verified?: boolean;
  email?: string;
  name?: string;
  isSuperAdmin?: boolean;
}

interface AuthedUser {
  userId: Id<'users'>;
  authed: Authed;
}

export async function createAuthedUser(
  t: T,
  options?: CreateAuthedUserOptions
): Promise<AuthedUser> {
  const userId = await t.run(async (ctx) => {
    return await ctx.db.insert('users', {
      name: options?.name ?? 'Jane Doe',
      email: options?.email ?? 'jane@example.com',
      emailVerificationTime:
        options?.verified === false ? undefined : Date.now(),
      isSuperAdmin: options?.isSuperAdmin
    });
  });

  return {
    userId,
    authed: t.withIdentity({
      subject: userId,
      tokenIdentifier: `token|${userId}`
    })
  };
}

export async function insertSystemRole(
  t: T,
  name: string
): Promise<Id<'roles'>> {
  return await t.run(async (ctx) => {
    return await ctx.db.insert('roles', {
      name,
      clinicId: null,
      isSystem: true
    });
  });
}

export async function getSystemRoleId(
  t: T,
  roleName: string
): Promise<Id<'roles'>> {
  return await t.run(async (ctx) => {
    const role = await ctx.db
      .query('roles')
      .withIndex('by_name_and_clinic', (q) =>
        q.eq('name', roleName).eq('clinicId', null)
      )
      .unique();
    if (!role) {
      throw new Error(`System role "${roleName}" not found`);
    }
    return role._id;
  });
}

export async function bootstrapClinic(t: T): Promise<{
  owner: AuthedUser;
  clinicId: Id<'clinics'>;
}> {
  const owner = await createAuthedUser(t, {
    email: 'owner@example.com',
    name: 'Clinic Owner'
  });
  const { clinicId } = await owner.authed.mutation(api.clinics.create, {
    name: 'Alpha Clinic',
    slug: 'alpha-clinic'
  });

  return { owner, clinicId };
}
