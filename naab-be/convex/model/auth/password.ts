import type { ConvexCredentials } from '@convex-dev/auth/providers/ConvexCredentials';
import {
  createAccount,
  invalidateSessions,
  modifyAccountCredentials,
  retrieveAccount,
  signInViaProvider
} from '@convex-dev/auth/server';
import type { Value } from 'convex/values';
import { internal } from '../../_generated/api';
import type { DataModel } from '../../_generated/dataModel';
import {
  getPasswordValidationFailure,
  passwordValidationFailureToErrorCode,
} from '@naab/shared/validation';
import { AppError, ERROR_CODES, type ErrorCode } from '../../lib/errors';
import { assertUserCanAuthenticate } from '../users';
import { SesOTP } from './sesOtp';

export type PasswordProfileParams = Record<string, Value | undefined>;

type AuthorizeCtx = Parameters<
  NonNullable<Parameters<typeof ConvexCredentials<DataModel>>[0]['authorize']>
>[1];

function readTrimmedString(
  params: PasswordProfileParams,
  key: string
): string | undefined {
  const value = params[key];
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readRequiredName(
  params: PasswordProfileParams,
  key: 'firstName' | 'lastName',
  missingCode: ErrorCode
): string {
  const value = readTrimmedString(params, key);

  if (!value) {
    throw new AppError(missingCode);
  }

  return value;
}

export function buildPasswordProfile(params: PasswordProfileParams) {
  const email = readTrimmedString(params, 'email')?.toLowerCase();

  if (!email) {
    throw new AppError(ERROR_CODES.EMAIL_REQUIRED);
  }

  const flow = readTrimmedString(params, 'flow');
  const firstName = readTrimmedString(params, 'firstName');
  const lastName = readTrimmedString(params, 'lastName');
  const requiresNames =
    flow === 'signUp' || firstName !== undefined || lastName !== undefined;

  const normalizedFirstName = requiresNames
    ? readRequiredName(params, 'firstName', ERROR_CODES.FIRST_NAME_REQUIRED)
    : undefined;
  const normalizedLastName = requiresNames
    ? readRequiredName(params, 'lastName', ERROR_CODES.LAST_NAME_REQUIRED)
    : undefined;

  const profile: {
    email: string;
    firstName?: string;
    lastName?: string;
    name?: string;
  } = { email };

  if (normalizedFirstName) {
    profile.firstName = normalizedFirstName;
  }
  if (normalizedLastName) {
    profile.lastName = normalizedLastName;
  }
  if (normalizedFirstName && normalizedLastName) {
    profile.name = `${normalizedFirstName} ${normalizedLastName}`;
  }

  return profile;
}

export function validatePasswordRequirements(password: string) {
  const failure = getPasswordValidationFailure(password);
  if (failure) {
    throw new AppError(passwordValidationFailureToErrorCode(failure));
  }
}

async function recycleUnverifiedPasswordSignup(
  ctx: AuthorizeCtx,
  email: string
) {
  await ctx.runMutation(internal.internal.auth.recycleUnverifiedPasswordSignup, {
    email
  });
}

export async function authorizePasswordSignIn(
  params: PasswordProfileParams,
  ctx: AuthorizeCtx
) {
  const flow = readTrimmedString(params, 'flow');
  const profile = buildPasswordProfile(params);
  const resetPassword = readTrimmedString(params, 'newPassword');

  if (!flow) {
    throw new AppError(ERROR_CODES.INVALID_AUTH_FLOW);
  }

  if (flow === 'signUp') {
    const password = readTrimmedString(params, 'password');

    if (!password) {
      throw new AppError(ERROR_CODES.PASSWORD_REQUIRED);
    }

    validatePasswordRequirements(password);
    await recycleUnverifiedPasswordSignup(ctx, profile.email);

    const created = await createAccount(ctx, {
      provider: 'password',
      account: { id: profile.email, secret: password },
      profile,
      shouldLinkViaEmail: true,
      shouldLinkViaPhone: false
    });

    if (!created.account.emailVerified) {
      return await signInViaProvider(ctx, SesOTP, {
        accountId: created.account._id,
        params
      });
    }

    return { userId: created.user._id };
  }

  if (flow === 'signIn') {
    const password = readTrimmedString(params, 'password');

    if (!password) {
      throw new AppError(ERROR_CODES.PASSWORD_REQUIRED);
    }

    let retrieved;
    try {
      retrieved = await retrieveAccount(ctx, {
        provider: 'password',
        account: { id: profile.email, secret: password }
      });
    } catch {
      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }

    assertUserCanAuthenticate(retrieved.user);

    if (!retrieved.account.emailVerified) {
      return await signInViaProvider(ctx, SesOTP, {
        accountId: retrieved.account._id,
        params
      });
    }

    return { userId: retrieved.user._id };
  }

  if (flow === 'email-verification') {
    const { account, user } = await retrieveAccount(ctx, {
      provider: 'password',
      account: { id: profile.email }
    });
    assertUserCanAuthenticate(user);

    return await signInViaProvider(ctx, SesOTP, {
      accountId: account._id,
      params
    });
  }

  if (flow === 'reset') {
    const { account, user } = await retrieveAccount(ctx, {
      provider: 'password',
      account: { id: profile.email }
    });
    assertUserCanAuthenticate(user);

    return await signInViaProvider(ctx, SesOTP, {
      accountId: account._id,
      params
    });
  }

  if (flow === 'reset-verification') {
    if (!resetPassword) {
      throw new AppError(ERROR_CODES.NEW_PASSWORD_REQUIRED);
    }

    validatePasswordRequirements(resetPassword);

    const { account: resetAccount, user: resetUser } = await retrieveAccount(ctx, {
      provider: 'password',
      account: { id: profile.email }
    });
    assertUserCanAuthenticate(resetUser);
    const result = await signInViaProvider(ctx, SesOTP, { params });
    if (!result) {
      throw new AppError(ERROR_CODES.INVALID_VERIFICATION_CODE);
    }

    const { userId, sessionId } = result;
    if (resetAccount.userId !== userId) {
      throw new AppError(ERROR_CODES.INVALID_VERIFICATION_CODE);
    }

    await modifyAccountCredentials(ctx, {
      provider: 'password',
      account: { id: profile.email, secret: resetPassword }
    });
    await invalidateSessions(ctx, {
      userId,
      except: [sessionId]
    });

    return { userId, sessionId };
  }

  throw new AppError(ERROR_CODES.INVALID_AUTH_FLOW);
}
