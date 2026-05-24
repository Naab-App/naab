import { ConvexCredentials } from '@convex-dev/auth/providers/ConvexCredentials';
import { convexAuth } from '@convex-dev/auth/server';
import type { DataModel } from './_generated/dataModel';
import { authorizeGoogleSignIn } from './model/auth/google';
import { authorizeAdminImpersonation } from './model/auth/impersonation';
import {
  authorizePasswordSignIn,
  passwordCredentialsCrypto
} from './model/auth/password';
import { SesOTP } from './model/auth/sesOtp';

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    ConvexCredentials<DataModel>({
      id: 'google',
      authorize: authorizeGoogleSignIn
    }),
    ConvexCredentials<DataModel>({
      id: 'admin-impersonation',
      authorize: authorizeAdminImpersonation
    }),
    ConvexCredentials<DataModel>({
      id: 'password',
      authorize: authorizePasswordSignIn,
      crypto: passwordCredentialsCrypto,
      extraProviders: [SesOTP]
    })
  ]
});
