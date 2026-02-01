import { authKeys, getSessionFn } from '@/api/auth';
import {
  clinicsKeys,
  getActiveClinicFn,
  getClinicsFn,
  getClinicsWithOwnerFn
} from '@/api/clinics';
import { myPermissionsQueryOptions } from '@/api/permissions';
import type { MyPermissionsResponse } from '@/api/permissions';
import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { toast } from 'sonner';

import { getRoutePermission } from '@/constants/core/route-permissions';
import { i18n } from '@/integrations/i18n';

const OWNER_WILDCARD = '*';

interface SessionPayload {
  data: {
    user?: {
      id: string;
      email: string;
      emailVerified: boolean;
    };
    session?: {
      activeOrganizationId?: string | null;
    };
  } | null;
}

interface RouteInfo {
  routeId: string;
  fullPath?: string;
  staticData?: {
    noProtection?: boolean;
    isAuthRoute?: boolean;
  };
}

type SessionUser = NonNullable<SessionPayload['data']>['user'];

export interface SessionData {
  user: SessionUser | null;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  activeOrganizationId: string | null;
}

export async function fetchSession(
  queryClient: QueryClient
): Promise<SessionData> {
  let sessionPayload: SessionPayload | null = null;
  try {
    sessionPayload = await queryClient.fetchQuery({
      queryKey: authKeys.getSession,
      queryFn: getSessionFn,
      staleTime: Infinity,
      gcTime: 1000 * 60 * 30,
      retry: false
    });
  } catch {
    sessionPayload = null;
  }

  const sessionUser = sessionPayload?.data?.user ?? null;
  const sessionData = sessionPayload?.data?.session;
  const isAuthenticated = !!sessionUser;
  const isEmailVerified = sessionUser?.emailVerified ?? false;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;

  return {
    user: sessionUser,
    isAuthenticated,
    isEmailVerified,
    activeOrganizationId
  };
}

export function requireAuthenticated(session: SessionData): void {
  if (!session.isAuthenticated) {
    throw redirect({ to: '/sign-in', replace: true });
  }
}

export function requireEmailVerified(session: SessionData): void {
  if (session.isAuthenticated && !session.isEmailVerified) {
    throw redirect({ to: '/sign-in', replace: true });
  }
}

export async function requireActiveOrganization(
  queryClient: QueryClient,
  session: SessionData
): Promise<void> {
  if (!session.activeOrganizationId) {
    const clinicsData = await fetchClinics(queryClient);
    if (clinicsData && clinicsData.length === 0) {
      throw redirect({ to: '/create-clinic', replace: true });
    }
    throw redirect({ to: '/select-clinic', replace: true });
  }
}

export async function validateClinicAccess(
  queryClient: QueryClient,
  activeOrganizationId: string
): Promise<void> {
  const activeClinic = await fetchActiveClinic(queryClient);
  if (!activeClinic) {
    throw redirect({ to: '/select-clinic', replace: true });
  }

  const clinicsWithOwner = await fetchClinicsWithOwner(queryClient);
  const activeClinicInfo = clinicsWithOwner?.find(
    (c) => c.id === activeOrganizationId
  );

  if (activeClinicInfo && activeClinicInfo.hasAccess === false) {
    queryClient.removeQueries({ queryKey: clinicsKeys.active });
    queryClient.removeQueries({ queryKey: authKeys.getSession });
    throw redirect({ to: '/select-clinic', replace: true });
  }
}

export async function checkRoutePermission(
  queryClient: QueryClient,
  routePath: string,
  activeOrganizationId: string,
  userId: string | null
): Promise<void> {
  const requiredPermission = getRoutePermission(routePath);
  if (!requiredPermission) return;

  let permissionsData: MyPermissionsResponse | null = null;
  try {
    permissionsData = await queryClient.ensureQueryData(
      myPermissionsQueryOptions({
        organizationId: activeOrganizationId,
        userId
      })
    );
  } catch {
    permissionsData = null;
  }

  if (!permissionsData) {
    toast.error(i18n.t('errors.permissionDenied'));
    throw redirect({ to: '/dashboard', replace: true });
  }

  const canAccess = hasPermission(
    permissionsData.permissions,
    permissionsData.isOwner,
    requiredPermission
  );
  if (!canAccess) {
    toast.error(i18n.t('errors.permissionDenied'));
    throw redirect({ to: '/dashboard', replace: true });
  }
}

export function hasPermission(
  permissions: string[],
  isOwner: boolean,
  permission: string
): boolean {
  if (isOwner) return true;
  if (permissions.includes(OWNER_WILDCARD)) return true;
  return permissions.includes(permission);
}

export async function prefetchIfAllowed<T>(
  queryClient: QueryClient,
  permissionsData: MyPermissionsResponse | null,
  permission: string,
  queryOptions: Parameters<QueryClient['ensureQueryData']>[0]
): Promise<T | undefined> {
  if (!permissionsData) return undefined;
  const canAccess = hasPermission(
    permissionsData.permissions,
    permissionsData.isOwner,
    permission
  );
  if (!canAccess) return undefined;
  return queryClient.ensureQueryData(queryOptions) as Promise<T>;
}

async function fetchClinics(queryClient: QueryClient) {
  try {
    return await queryClient.fetchQuery({
      queryKey: clinicsKeys.list(),
      queryFn: getClinicsFn,
      staleTime: Infinity,
      gcTime: 1000 * 60 * 30,
      retry: false
    });
  } catch {
    return null;
  }
}

async function fetchActiveClinic(queryClient: QueryClient) {
  try {
    return await queryClient.fetchQuery({
      queryKey: clinicsKeys.active,
      queryFn: getActiveClinicFn,
      staleTime: Infinity,
      gcTime: 1000 * 60 * 30,
      retry: false
    });
  } catch {
    return null;
  }
}

async function fetchClinicsWithOwner(queryClient: QueryClient) {
  try {
    return await queryClient.fetchQuery({
      queryKey: clinicsKeys.listWithOwner(),
      queryFn: getClinicsWithOwnerFn,
      staleTime: Infinity,
      gcTime: 1000 * 60 * 30,
      retry: false
    });
  } catch {
    return null;
  }
}

export function isAuthRoute(routeInfo: RouteInfo): boolean {
  return routeInfo.staticData?.isAuthRoute ?? false;
}

export function isProtectedRoute(routeInfo: RouteInfo): boolean {
  return !routeInfo.staticData?.noProtection;
}

export function isClinicSetupRoute(routeId: string): boolean {
  return (
    routeId === '/_auth/create-clinic' || routeId === '/_auth/select-clinic'
  );
}

export function isEmailVerificationRoute(routeId: string): boolean {
  return routeId === '/_auth/verify-email' || routeId === '/_auth/verify-otp';
}

export async function handleAuthenticatedRedirect(
  session: SessionData
): Promise<void> {
  if (!session.activeOrganizationId) {
    throw redirect({ to: '/select-clinic', replace: true });
  }
  throw redirect({ to: '/dashboard', replace: true });
}
