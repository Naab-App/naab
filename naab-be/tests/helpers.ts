import { ConvexError } from 'convex/values';
import { convexTest } from 'convex-test';
import { expect } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import schema from '../convex/schema';

const modules = import.meta.glob('../convex/**/*.*s');

type T = ReturnType<typeof convexTest>;
type Authed = ReturnType<T['withIdentity']>;
type RunCtx = Parameters<Parameters<T['run']>[0]>[0];

async function runDb<R>(t: T, fn: (ctx: RunCtx) => Promise<R>): Promise<R> {
  return t.run((ctx) => fn(ctx));
}

export function makeTest(): T {
  return convexTest({ schema, modules });
}

export function expectAppErrorCode(error: unknown, code: string): void {
  expect(error).toBeInstanceOf(ConvexError);
  const data = (error as ConvexError<string | { code?: string }>).data;
  expect(
    typeof data === 'string'
      ? (JSON.parse(data) as { code?: string }).code
      : data?.code
  ).toBe(code);
}

function expectThrownWithCode(run: () => unknown, code: string): void {
  try {
    run();
    throw new Error(`expected rejection with code ${code}`);
  } catch (error) {
    expectAppErrorCode(error, code);
  }
}

export function expectThrowsAppError(run: () => unknown, code: string): void {
  expectThrownWithCode(run, code);
}

export async function expectRejectedWithCode(
  run: Promise<unknown> | (() => Promise<unknown>),
  code: string
): Promise<void> {
  try {
    await (typeof run === 'function' ? run() : run);
    throw new Error(`expected rejection with code ${code}`);
  } catch (error) {
    expectAppErrorCode(error, code);
  }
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
  const userId = await runDb(t, (ctx) =>
    ctx.db.insert('users', {
      name: options?.name ?? 'Jane Doe',
      email: options?.email ?? 'jane@example.com',
      emailVerificationTime:
        options?.verified === false ? undefined : Date.now(),
      isSuperAdmin: options?.isSuperAdmin
    })
  );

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
  return runDb(t, (ctx) =>
    ctx.db.insert('roles', { name, clinicId: null, isSystem: true })
  );
}

export async function getSystemRoleId(
  t: T,
  roleName: string
): Promise<Id<'roles'>> {
  return runDb(t, async (ctx) => {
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
