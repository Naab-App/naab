import { ConvexCredentials } from '@convex-dev/auth/providers/ConvexCredentials';
import { convexAuth, createAccount } from '@convex-dev/auth/server';
import { Scrypt } from 'lucia';
import { internal } from './_generated/api';
import type { DataModel } from './_generated/dataModel';
import { AppError, ERROR_CODES } from './lib/errors';
import {
  buildGoogleProfile,
  splitGoogleAccountProfile,
  verifyGoogleIdToken
} from './model/auth/google';
import { authorizePasswordSignIn } from './model/auth/password';
import { SesOTP } from './model/auth/sesOtp';
import { assertUserCanAuthenticate } from './model/users';

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    ConvexCredentials<DataModel>({
      id: 'google',
      authorize: async (params, ctx) => {
        const idToken =
          typeof params.idToken === 'string' ? params.idToken : undefined;

        if (!idToken) {
          throw new AppError(ERROR_CODES.GOOGLE_ID_TOKEN_REQUIRED);
        }

        const googleProfile = buildGoogleProfile(
          await verifyGoogleIdToken(idToken)
        );
        const { accountId, pictureUrl, userProfile } =
          splitGoogleAccountProfile(googleProfile);
        const existingGoogleAccountUserId = await ctx.runQuery(
          internal.internal.userAvatars.getGoogleAccountUserId,
          { accountId }
        );
        const { user } = await createAccount(ctx, {
          provider: 'google',
          account: { id: accountId },
          profile: userProfile,
          shouldLinkViaEmail: userProfile.emailVerified
        });
        assertUserCanAuthenticate(user);

        if (!existingGoogleAccountUserId && pictureUrl) {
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
    }),
    ConvexCredentials<DataModel>({
      id: 'admin-impersonation',
      authorize: async (params, ctx) => {
        const ticket =
          typeof params.ticket === 'string' ? params.ticket : undefined;
        if (!ticket) {
          throw new AppError(ERROR_CODES.UNAUTHENTICATED);
        }

        return await ctx.runMutation(
          internal.adminUsers.consumeImpersonationTicket,
          { ticket }
        );
      }
    }),
    ConvexCredentials<DataModel>({
      id: 'password',
      async authorize(params, ctx) {
        return await authorizePasswordSignIn(params, ctx);
      },
      crypto: {
        async hashSecret(password: string) {
          return await new Scrypt().hash(password);
        },
        async verifySecret(password: string, hash: string) {
          return await new Scrypt().verify(hash, password);
        }
      },
      extraProviders: [SesOTP]
    })
  ]
});
