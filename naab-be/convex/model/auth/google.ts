import type { GoogleProfile } from '@auth/core/providers/google';
import { createAccount } from '@convex-dev/auth/server';
import { decodeProtectedHeader, importJWK, jwtVerify, type JWK } from 'jose';
import { internal } from '../../_generated/api';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { assertUserCanAuthenticate } from '../users';
import {
  readAuthStringParam,
  type AuthorizeCtx,
  type AuthProviderParams
} from './params';

function readGoogleClientId(): string {
  const clientId =
    process.env.AUTH_GOOGLE_ID?.trim() || process.env.GOOGLE_CLIENT_ID?.trim();

  if (!clientId) {
    throw new AppError(ERROR_CODES.GOOGLE_OAUTH_NOT_CONFIGURED);
  }

  return clientId;
}

async function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile> {
  const { kid, alg: jwtAlg } = decodeProtectedHeader(idToken);

  if (!kid || !jwtAlg) {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!response.ok) {
    throw new AppError(ERROR_CODES.GOOGLE_CERTS_UNAVAILABLE);
  }

  const { keys } = (await response.json()) as {
    keys?: (JWK & { kid: string })[];
  };
  if (!Array.isArray(keys)) {
    throw new AppError(ERROR_CODES.GOOGLE_CERTS_UNAVAILABLE);
  }

  const jwk = keys.find((key) => key.kid === kid);
  if (!jwk) {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  const { payload } = await jwtVerify(idToken, await importJWK(jwk, jwk.alg), {
    algorithms: [jwtAlg],
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: readGoogleClientId(),
    maxTokenAge: '1h',
    clockTolerance: 5
  });

  if (typeof payload.email !== 'string' || typeof payload.sub !== 'string') {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  return payload as GoogleProfile;
}

export function mapGoogleSignInAccount(profile: GoogleProfile) {
  const email = profile.email.trim().toLowerCase();
  const firstName = profile.given_name?.trim() || undefined;
  const lastName = profile.family_name?.trim() || undefined;
  const name =
    (firstName && lastName && `${firstName} ${lastName}`) ||
    profile.name?.trim() ||
    firstName ||
    email;
  const pictureUrl = profile.picture?.trim();

  return {
    accountId: profile.sub,
    pictureUrl: pictureUrl ?? null,
    userProfile: {
      email,
      emailVerified: profile.email_verified,
      name,
      ...(firstName && { firstName }),
      ...(lastName && { lastName })
    }
  };
}

export async function authorizeGoogleSignIn(
  params: AuthProviderParams,
  ctx: AuthorizeCtx
) {
  const idToken = readAuthStringParam(params, 'idToken');
  if (!idToken) {
    throw new AppError(ERROR_CODES.GOOGLE_ID_TOKEN_REQUIRED);
  }

  const { accountId, pictureUrl, userProfile } = mapGoogleSignInAccount(
    await verifyGoogleIdToken(idToken)
  );
  const { user } = await createAccount(ctx, {
    provider: 'google',
    account: { id: accountId },
    profile: userProfile,
    shouldLinkViaEmail: userProfile.emailVerified
  });
  assertUserCanAuthenticate(user);

  if (pictureUrl && !user.image && !user.imageStorageId) {
    await ctx.scheduler.runAfter(
      0,
      internal.internal.userAvatars.importGoogleAvatar,
      {
        userId: user._id,
        pictureUrl
      }
    );
  }

  return { userId: user._id };
}
