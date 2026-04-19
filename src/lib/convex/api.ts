import { anyApi } from 'convex/server';
import type { FunctionReference } from 'convex/server';

interface ConvexCurrentUser {
  _id: string;
  _creationTime: number;
  name?: string;
  image?: string;
  email?: string;
  emailVerificationTime?: number;
  phone?: string;
  phoneVerificationTime?: number;
  isAnonymous?: boolean;
  firstName?: string;
  lastName?: string;
}

interface ConvexAuthAccountSummary {
  providerId: string;
  providerAccountId: string;
}

type ConvexMemberStatus = 'pending' | 'active';

interface ConvexClinicSelectionItem {
  id: string;
  memberId: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
  status: ConvexMemberStatus;
  isActive: boolean;
}

interface ConvexActiveClinic {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
}

interface ConvexClinicMemberUser {
  _id: string;
  name?: string;
  email?: string;
  image?: string;
  firstName?: string;
  lastName?: string;
}

interface ConvexMemberOverride {
  id: string;
  permission: string;
  effect: 'grant' | 'revoke';
}

interface ConvexClinicMemberRow {
  memberId: string;
  userId: string;
  user: ConvexClinicMemberUser | null;
  roleId: string;
  role: string | null;
  status: ConvexMemberStatus;
  invitedBy: string | null;
  invitedAt: number | null;
  acceptedAt: number | null;
  joinedAt: number;
  dentistId: string | null;
  commissionRate: number | null;
  overrides: ConvexMemberOverride[];
}

interface ConvexPendingInvitation {
  memberId: string;
  clinic: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
  role: string | null;
  invitedAt: number;
  invitedBy: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
}

interface ConvexClinicRole {
  _id: string;
  _creationTime: number;
  name: string;
  description?: string;
  clinicId: string | null;
  isSystem: boolean;
  permissions: string[];
}

type ConvexSubscriptionState =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid'
  | 'paused'
  | 'none';

type ConvexSubscriptionPlan = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';

interface ConvexSubscriptionLimits {
  maxBranches: number;
  maxDentists: number;
  maxPatients: number;
  maxVisits: number;
  maxStorageMb: number;
  maxTeamMembers: number;
}

interface ConvexSubscriptionUsage {
  branches: number;
  dentists: number;
  patients: number;
  visits: number;
  storageMb: number;
  teamMembers: number;
}

interface ConvexClinicSubscriptionInfo {
  clinicId: string;
  plan: ConvexSubscriptionPlan;
  status: ConvexSubscriptionState;
  limits: ConvexSubscriptionLimits;
  usage: ConvexSubscriptionUsage;
  billingReferenceId: string | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
  isTrialExpired: boolean;
  isInGracePeriod: boolean;
  gracePeriodEnd: string | null;
  hasAccess: boolean;
}

interface ConvexSubscriptionPlanItem {
  id: ConvexSubscriptionPlan;
  name: string;
  trialDays: number;
  limits: ConvexSubscriptionLimits;
}

export interface ConvexNotification {
  _id: string;
  _creationTime: number;
  userId: string;
  clinicId: string | null;
  actorUserId: string | null;
  type: string;
  title: string;
  body: string | null;
  actionUrl: string | null;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  readAt: number | null;
  createdAt: number;
  updatedAt: number;
}

interface PublicApiType {
  clinics: {
    create: FunctionReference<
      'mutation',
      'public',
      {
        name: string;
        slug: string;
        logo?: string;
      },
      { clinicId: string }
    >;
    listForSelection: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexClinicSelectionItem[]
    >;
    getActive: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexActiveClinic | null
    >;
    setActive: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { clinicId: string }
    >;
  };
  clinicMembers: {
    list: FunctionReference<
      'query',
      'public',
      { clinicId: string },
      ConvexClinicMemberRow[]
    >;
    invite: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; email: string; roleId: string },
      { memberId: string; userId: string }
    >;
    cancelInvite: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; memberId: string },
      { memberId: string }
    >;
  };
  invitations: {
    listMine: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexPendingInvitation[]
    >;
    accept: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { memberId: string; clinicId: string }
    >;
    reject: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { memberId: string }
    >;
  };
  roles: {
    listForClinic: FunctionReference<
      'query',
      'public',
      { clinicId: string },
      ConvexClinicRole[]
    >;
  };
  subscriptions: {
    getForActiveClinic: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexClinicSubscriptionInfo | null
    >;
    getForClinic: FunctionReference<
      'query',
      'public',
      { clinicId: string },
      ConvexClinicSubscriptionInfo
    >;
    getPlans: FunctionReference<
      'query',
      'public',
      { clinicId?: string },
      {
        plans: ConvexSubscriptionPlanItem[];
        currentPlan: ConvexSubscriptionPlan | null;
      }
    >;
    startTrial: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; plan: ConvexSubscriptionPlan },
      { subscriptionId: string }
    >;
    adminStartTrial: FunctionReference<
      'mutation',
      'public',
      { clinicId: string; plan: ConvexSubscriptionPlan },
      { subscriptionId: string }
    >;
    adminActivatePlan: FunctionReference<
      'mutation',
      'public',
      {
        clinicId: string;
        plan: ConvexSubscriptionPlan;
        periodEndsAt?: number;
        cancelAtPeriodEnd?: boolean;
        status?: 'active' | 'past_due' | 'canceled';
      },
      { subscriptionId: string }
    >;
    adminRemovePlan: FunctionReference<
      'mutation',
      'public',
      { clinicId: string },
      { removedSubscriptionId: string | null }
    >;
  };
  notifications: {
    listMine: FunctionReference<
      'query',
      'public',
      { limit?: number; unreadOnly?: boolean },
      ConvexNotification[]
    >;
    getUnreadCount: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      number
    >;
    markAsRead: FunctionReference<
      'mutation',
      'public',
      { notificationId: string },
      { notificationId: string; isRead: boolean; readAt: number | null }
    >;
    markAllAsRead: FunctionReference<
      'mutation',
      'public',
      Record<string, never>,
      { updatedCount: number }
    >;
  };
  users: {
    getCurrentUser: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexCurrentUser | null
    >;
    listCurrentUserAuthAccounts: FunctionReference<
      'query',
      'public',
      Record<string, never>,
      ConvexAuthAccountSummary[]
    >;
  };
}

export const api = anyApi as unknown as PublicApiType;
