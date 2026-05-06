import type { GoogleProfile } from '@auth/core/providers/google';
export declare function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile>;
export declare function buildGoogleProfile(profile: GoogleProfile): {
    id: string;
    email: string;
    emailVerified: boolean;
    firstName?: string;
    lastName?: string;
    name: string;
    pictureUrl?: string;
};
export declare function splitGoogleAccountProfile(profile: ReturnType<typeof buildGoogleProfile>): {
    accountId: string;
    pictureUrl: string | null;
    userProfile: {
        email: string;
        emailVerified: boolean;
        firstName?: string;
        lastName?: string;
        name: string;
    };
};
