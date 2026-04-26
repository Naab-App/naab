import type { SessionResponse } from '@/lib/convex/data/auth';

export interface SessionProperties {
  user?: NonNullable<SessionResponse['data']>['user'];
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  activeOrganizationId?: string;
}
