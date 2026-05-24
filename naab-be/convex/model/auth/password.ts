import {
  createAccount,
  invalidateSessions,
  modifyAccountCredentials,
  retrieveAccount,
  signInViaProvider
} from '@convex-dev/auth/server';
import { Scrypt } from 'lucia';
import type { GenericActionCtx, GenericDataModel } from 'convex/server';
import type { Doc, Id } from '../../_generated/dataModel';
import { internal } from '../../_generated/api';
import {
  getPasswordValidationFailure,
  passwordValidationFailureToErrorCode,
} from '@naab/shared/validation';
import { AppError, ERROR_CODES, type ErrorCode } from '../../lib/errors';
import { assertUserCanAuthenticate } from '../users';
import {
  readAuthStringParam,
  type AuthProviderParams,
  type AuthorizeCtx
} from './params';
import { SesOTP } from './sesOtp';

const passwordScrypt = new Scrypt();

export const passwordCredentialsCrypto = {
  hashSecret(password: string) {
    return passwordScrypt.hash(password);
  },
  verifySecret(password: string, hash: string) {
    return passwordScrypt.verify(hash, password);
  }
};

function readTrimmedString(
  params: AuthProviderParams,
  key: string
): string | undefined {
  const value = readAuthStringParam(params, key)?.trim();
  return value && value.length > 0 ? value : undefined;
}

function readRequiredName(
  params: AuthProviderParams,
  key: 'firstName' | 'lastName',
  missingCode: ErrorCode
): string {
  const value = readTrimmedString(params, key);
  if (!value) {
    throw new AppError(missingCode);
  }

  return value;
}

function requirePassword(params: AuthProviderParams): string {
  const password = readTrimmedString(params, 'password');
  if (!password) {
    throw new AppError(ERROR_CODES.PASSWORD_REQUIRED);
  }

  return password;
}

export function buildPasswordProfile(params: AuthProviderParams) {
  const email = readTrimmedString(params, 'email')?.toLowerCase();
  if (!email) {
    throw new AppError(ERROR_CODES.EMAIL_REQUIRED);
  }

  const flow = readTrimmedString(params, 'flow');
  const firstName = readTrimmedString(params, 'firstName');
  const lastName = readTrimmedString(params, 'lastName');
  if (flow !== 'signUp' && firstName === undefined && lastName === undefined) {
    return { email };
  }

  const normalizedFirstName = readRequiredName(
    params,
    'firstName',
    ERROR_CODES.FIRST_NAME_REQUIRED
  );
  const normalizedLastName = readRequiredName(
    params,
    'lastName',
    ERROR_CODES.LAST_NAME_REQUIRED
  );

  return {
    email,
    firstName: normalizedFirstName,
    lastName: normalizedLastName,
    name: `${normalizedFirstName} ${normalizedLastName}`
  };
}

export function validatePasswordRequirements(password: string) {
  const failure = getPasswordValidationFailure(password);
  if (failure) {
    throw new AppError(passwordValidationFailureToErrorCode(failure));
  }
}

async function finishPasswordSignIn(
  ctx: AuthorizeCtx,
  params: AuthProviderParams,
  retrieved: {
    account: { _id: string; emailVerified?: string | null };
    user: unknown;
  }
) {
  assertUserCanAuthenticate(retrieved.user);

  if (!retrieved.account.emailVerified) {
    return signInViaProvider(ctx, SesOTP, {
      accountId: retrieved.account._id as Id<'authAccounts'>,
      params
    });
  }

  return { userId: retrieved.user._id };
}

async function startOtpForEmail(
  ctx: AuthorizeCtx,
  email: string,
  params: AuthProviderParams
) {
  const { account, user } = await retrieveAccount(ctx, {
    provider: 'password',
    account: { id: email }
  });
  assertUserCanAuthenticate(user);

  return signInViaProvider(ctx, SesOTP, {
    accountId: account._id as Id<'authAccounts'>,
    params
  });
}

export async function authorizePasswordSignIn(
  params: AuthProviderParams,
  ctx: AuthorizeCtx
) {
  const flow = readTrimmedString(params, 'flow');
  const profile = buildPasswordProfile(params);
  const resetPassword = readTrimmedString(params, 'newPassword');

  if (!flow) {
    throw new AppError(ERROR_CODES.INVALID_AUTH_FLOW);
  }

  if (flow === 'signUp') {
    const password = requirePassword(params);
    validatePasswordRequirements(password);
    await ctx.runMutation(internal.internal.auth.recycleUnverifiedPasswordSignup, {
      email: profile.email
    });

    const created = await createAccount(ctx, {
      provider: 'password',
      account: { id: profile.email, secret: password },
      profile: Object.fromEntries(
        Object.entries(profile).filter(([, value]) => value !== undefined)
      ) as Record<string, string>,
      shouldLinkViaEmail: true,
      shouldLinkViaPhone: false
    });

    return finishPasswordSignIn(ctx, params, created);
  }

  if (flow === 'signIn') {
    const password = requirePassword(params);
    let retrieved;
    try {
      retrieved = await retrieveAccount(ctx, {
        provider: 'password',
        account: { id: profile.email, secret: password }
      });
    } catch {
      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }

    return finishPasswordSignIn(ctx, params, retrieved);
  }

  if (flow === 'email-verification' || flow === 'reset') {
    return startOtpForEmail(ctx, profile.email, params);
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
    await invalidateSessions(ctx, { userId, except: [sessionId] });

    return { userId, sessionId };
  }

  throw new AppError(ERROR_CODES.INVALID_AUTH_FLOW);
}

export async function verifyUserPassword(
  ctx: GenericActionCtx<GenericDataModel>,
  user: Pick<Doc<'users'>, '_id' | 'email'>,
  password: string
): Promise<void> {
  const email = user.email?.trim().toLowerCase();
  if (!email) {
    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }

  const secret = password.trim();
  if (secret.length === 0) {
    throw new AppError(ERROR_CODES.PASSWORD_REQUIRED);
  }

  try {
    const result = await retrieveAccount(ctx, {
      provider: 'password',
      account: { id: email, secret }
    });

    if (result.user._id !== user._id) {
      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }
}
