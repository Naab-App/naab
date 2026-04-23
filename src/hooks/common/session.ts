import type { SessionResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';

type SessionData = NonNullable<SessionResponse['data']>;

export function useSession() {
  const user = useQuery(convexApi.users.getCurrentUser, {});
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    !user ? 'skip' : {}
  );
  const isUserLoading = user === undefined;
  const isActiveClinicLoading =
    Boolean(user) && activeClinic === undefined;
  const data: SessionData | null = user
    ? {
        session: {
          activeOrganizationId: activeClinic?.id ?? null
        },
        user: {
          id: user._id,
          name: user.name ?? '',
          email: user.email ?? '',
          emailVerified: Boolean(user.emailVerificationTime)
        }
      }
    : null;

  return {
    data,
    isPending: isUserLoading || isActiveClinicLoading,
    isLoading: isUserLoading || isActiveClinicLoading,
    error: null
  };
}
