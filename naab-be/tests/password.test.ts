import { describe, expect, test } from 'vitest';
import { internal } from '../convex/_generated/api';
import {
  buildGoogleProfile,
  splitGoogleAccountProfile
} from '../convex/model/auth/google';
import {
  buildPasswordProfile,
  validatePasswordRequirements
} from '../convex/model/auth/password';
import { ERROR_CODES } from '../convex/lib/errors';
import { expectRejectedWithCode, makeTest } from './helpers';

const sampleGoogleClaims = {
  aud: 'audience',
  azp: 'client',
  email: '  JANE@EXAMPLE.COM  ',
  email_verified: true,
  exp: 0,
  family_name: ' Doe ',
  given_name: ' Jane ',
  iat: 0,
  iss: 'https://accounts.google.com',
  name: 'Jane Doe',
  picture: ' https://example.com/avatar.png ',
  sub: 'google-user-1'
} as const;

const normalizedGoogleProfile = {
  id: 'google-user-1',
  email: 'jane@example.com',
  emailVerified: true,
  firstName: 'Jane',
  lastName: 'Doe',
  name: 'Jane Doe',
  pictureUrl: 'https://example.com/avatar.png'
};

describe('buildPasswordProfile', () => {
  test('normalizes signup profile fields', () => {
    expect(
      buildPasswordProfile({
        email: '  JANE@EXAMPLE.COM  ',
        firstName: ' Jane ',
        lastName: ' Doe ',
        flow: 'signUp'
      })
    ).toEqual({
      email: 'jane@example.com',
      firstName: 'Jane',
      lastName: 'Doe',
      name: 'Jane Doe'
    });
  });
});

describe('buildGoogleProfile', () => {
  test('maps google profile fields into the users schema shape', () => {
    expect(buildGoogleProfile(sampleGoogleClaims)).toEqual(
      normalizedGoogleProfile
    );
  });

  test('separates provider account id from the users-table profile payload', () => {
    expect(
      splitGoogleAccountProfile(buildGoogleProfile(sampleGoogleClaims))
    ).toEqual({
      accountId: 'google-user-1',
      pictureUrl: 'https://example.com/avatar.png',
      userProfile: {
        email: 'jane@example.com',
        emailVerified: true,
        firstName: 'Jane',
        lastName: 'Doe',
        name: 'Jane Doe'
      }
    });
  });
});

describe('validatePasswordRequirements', () => {
  test('throws AppError(PASSWORD_TOO_SHORT) when the password is shorter than 8 characters', async () => {
    await expectRejectedWithCode(
      Promise.resolve().then(() => validatePasswordRequirements('short7')),
      ERROR_CODES.PASSWORD_TOO_SHORT
    );
  });

  test('throws PASSWORD_REQUIRES_NUMBER when the password has no digit', async () => {
    await expectRejectedWithCode(
      Promise.resolve().then(() => validatePasswordRequirements('Longenough!')),
      ERROR_CODES.PASSWORD_REQUIRES_NUMBER
    );
  });

  test('throws PASSWORD_REQUIRES_SPECIAL_SYMBOL when the password has no special symbol', async () => {
    await expectRejectedWithCode(
      Promise.resolve().then(() => validatePasswordRequirements('Longenough1')),
      ERROR_CODES.PASSWORD_REQUIRES_SPECIAL_SYMBOL
    );
  });

  test('accepts a password that meets all shared requirements', () => {
    expect(() => validatePasswordRequirements('Longenough1!')).not.toThrow();
  });
});

describe('recycleUnverifiedPasswordSignup', () => {
  test('rejects signup when the password account already belongs to a verified user', async () => {
    const t = makeTest();
    await t.run(async (ctx) => {
      const userId = await ctx.db.insert('users', {
        email: 'jane@example.com',
        emailVerificationTime: Date.now()
      });
      await ctx.db.insert('authAccounts', {
        userId,
        provider: 'password',
        providerAccountId: 'jane@example.com',
        emailVerified: 'jane@example.com'
      });
    });

    await expectRejectedWithCode(
      t.mutation(internal.internal.auth.recycleUnverifiedPasswordSignup, {
        email: 'jane@example.com'
      }),
      ERROR_CODES.ACCOUNT_ALREADY_EXISTS
    );
  });
});
