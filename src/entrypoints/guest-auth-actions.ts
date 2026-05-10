import { resolveConvexDeploymentUrl } from '@/lib/convex/resolve-deployment-url';

const CONVEX_AUTH_JWT_STORAGE_KEY = '__convexAuthJWT';
const CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY = '__convexAuthRefreshToken';
const CONVEX_AUTH_VERIFIER_STORAGE_KEY = '__convexAuthOAuthVerifier';

interface ConvexAuthTokens {
  token: string;
  refreshToken: string;
}

interface ConvexAuthSignInResult {
  redirect?: string;
  verifier?: string;
  tokens?: ConvexAuthTokens | null;
}

interface PasswordSignInArgs {
  email: string;
  password: string;
}

const deploymentUrl = resolveConvexDeploymentUrl(
  import.meta.env.VITE_CONVEX_URL
);

function requireDeploymentUrl(): string {
  if (!deploymentUrl) {
    throw new Error('Convex client is not configured');
  }

  return deploymentUrl;
}

function getConvexAuthStorageKey(key: string): string {
  const escapedNamespace = requireDeploymentUrl().replace(/[^a-zA-Z0-9]/g, '');

  return `${key}_${escapedNamespace}`;
}

function readStorageValue(key: string): string | null {
  try {
    return window.localStorage.getItem(getConvexAuthStorageKey(key));
  } catch {
    return null;
  }
}

function writeStorageValue(key: string, value: string): void {
  try {
    window.localStorage.setItem(getConvexAuthStorageKey(key), value);
  } catch {
    void 0;
  }
}

function removeStorageValue(key: string): void {
  try {
    window.localStorage.removeItem(getConvexAuthStorageKey(key));
  } catch {
    void 0;
  }
}

function storeTokens(tokens: ConvexAuthTokens | null): void {
  if (!tokens) {
    removeStorageValue(CONVEX_AUTH_JWT_STORAGE_KEY);
    removeStorageValue(CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY);

    return;
  }

  writeStorageValue(CONVEX_AUTH_JWT_STORAGE_KEY, tokens.token);
  writeStorageValue(CONVEX_AUTH_REFRESH_TOKEN_STORAGE_KEY, tokens.refreshToken);
}

async function callSignIn(
  provider: 'password' | 'google',
  params: Record<string, unknown>
): Promise<ConvexAuthSignInResult> {
  const { ConvexHttpClient } = await import('convex/browser');
  const client = new ConvexHttpClient(requireDeploymentUrl());
  const verifier = readStorageValue(CONVEX_AUTH_VERIFIER_STORAGE_KEY);
  removeStorageValue(CONVEX_AUTH_VERIFIER_STORAGE_KEY);

  return (await client.action(
    'auth:signIn' as never,
    {
      provider,
      params,
      verifier: verifier ?? undefined
    } as never
  )) as ConvexAuthSignInResult;
}

export async function signInWithPassword(args: PasswordSignInArgs) {
  const result = await callSignIn('password', {
    email: args.email,
    password: args.password,
    flow: 'signIn'
  });

  if (result.redirect && result.verifier) {
    writeStorageValue(CONVEX_AUTH_VERIFIER_STORAGE_KEY, result.verifier);
    window.location.href = result.redirect;

    return { signingIn: false };
  }

  if (result.tokens !== undefined) {
    storeTokens(result.tokens);

    return { signingIn: result.tokens !== null };
  }

  return { signingIn: false };
}

export async function signInWithGoogle(idToken: string) {
  const result = await callSignIn('google', { idToken });

  if (result.tokens !== undefined) {
    storeTokens(result.tokens);

    return { signingIn: result.tokens !== null };
  }

  return { signingIn: false };
}

export function readErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') {
    return null;
  }

  const data = (error as { data?: unknown }).data;
  const dataCode =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as { code?: unknown }).code
      : data;
  const code = (error as { code?: unknown }).code ?? dataCode;

  return typeof code === 'string' ? code : null;
}
