import type { GoogleProfile } from '@auth/core/providers/google';
import { decodeProtectedHeader, importJWK, jwtVerify } from 'jose';
import { AppError, ERROR_CODES } from '../../lib/errors';

interface GoogleCertJwk {
  kid: string;
  alg: string;
  kty: string;
  use: string;
  n: string;
  e: string;
}

function readGoogleClientId(): string {
  const clientId =
    process.env.AUTH_GOOGLE_ID?.trim() || process.env.GOOGLE_CLIENT_ID?.trim();

  if (!clientId) {
    throw new AppError(ERROR_CODES.GOOGLE_OAUTH_NOT_CONFIGURED);
  }

  return clientId;
}

export async function verifyGoogleIdToken(
  idToken: string
): Promise<GoogleProfile> {
  const { kid, alg: jwtAlg } = decodeProtectedHeader(idToken);

  if (!kid || !jwtAlg) {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!response.ok) {
    throw new AppError(ERROR_CODES.GOOGLE_CERTS_UNAVAILABLE);
  }

  const { keys } = (await response.json()) as { keys?: GoogleCertJwk[] };
  if (!Array.isArray(keys)) {
    throw new AppError(ERROR_CODES.GOOGLE_CERTS_UNAVAILABLE);
  }

  const jwk = keys.find((key) => key.kid === kid);
  if (!jwk) {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  const publicKey = await importJWK(jwk, jwk.alg);
  const { payload } = await jwtVerify(idToken, publicKey, {
    algorithms: [jwtAlg],
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: readGoogleClientId(),
    maxTokenAge: '1h',
    clockTolerance: 5
  });

  if (typeof payload.email !== 'string') {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  if (typeof payload.sub !== 'string') {
    throw new AppError(ERROR_CODES.INVALID_GOOGLE_CREDENTIAL);
  }

  return payload as GoogleProfile;
}

export function buildGoogleProfile(profile: GoogleProfile) {
  const email = profile.email.trim().toLowerCase();
  const firstName = profile.given_name?.trim() || undefined;
  const lastName = profile.family_name?.trim() || undefined;
  const mappedProfile: {
    id: string;
    email: string;
    emailVerified: boolean;
    firstName?: string;
    lastName?: string;
    name: string;
    pictureUrl?: string;
  } = {
    id: profile.sub,
    email,
    emailVerified: profile.email_verified,
    name:
      (firstName && lastName && `${firstName} ${lastName}`) ||
      profile.name?.trim() ||
      firstName ||
      email
  };

  if (firstName) {
    mappedProfile.firstName = firstName;
  }
  if (lastName) {
    mappedProfile.lastName = lastName;
  }

  const pictureUrl = profile.picture?.trim();
  if (pictureUrl) {
    mappedProfile.pictureUrl = pictureUrl;
  }

  return mappedProfile;
}

export function splitGoogleAccountProfile(
  profile: ReturnType<typeof buildGoogleProfile>
) {
  const { id, pictureUrl, ...userProfile } = profile;

  return {
    accountId: id,
    pictureUrl: pictureUrl ?? null,
    userProfile
  };
}
