import { useCallback, useMemo } from 'react';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type { StaffMemberRow } from '@/lib/convex/data/staff/types';
import { hooks as stockHooks } from '@/lib/convex/data/stock';
import {
  BuildingsIcon,
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  FileArrowDownIcon,
  GearIcon,
  HouseIcon,
  type Icon,
  PackageIcon,
  PillIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/hooks/common/direction';
import { isDashboardPath, normalizePathname } from '@/utils/core/pathname';

interface BreadcrumbItem {
  href: string;
  label: string;
  icon: Icon;
  isCurrent: boolean;
  isLoading?: boolean;
}

interface BreadcrumbsHook {
  items: BreadcrumbItem[];
  direction: 'ltr' | 'rtl';
  navigate: (href: string) => void;
}

type BreadcrumbLabelKey =
  | 'commandPalette.items.patients'
  | 'commandPalette.items.reservations'
  | 'commandPalette.items.sales'
  | 'commandPalette.items.reports'
  | 'commandPalette.items.branches'
  | 'commandPalette.items.staff'
  | 'commandPalette.items.profile'
  | 'commandPalette.items.settings'
  | 'commandPalette.items.clinic'
  | 'commandPalette.items.treatments'
  | 'commandPalette.items.allergies'
  | 'commandPalette.items.medicines'
  | 'commandPalette.items.stock'
  | 'commandPalette.items.families'
  | 'commandPalette.items.adminUsers'
  | 'breadcrumbs.patient'
  | 'breadcrumbs.family'
  | 'breadcrumbs.newStock'
  | 'breadcrumbs.editStock'
  | 'breadcrumbs.staffMember';

const ROUTE_METADATA: Record<
  string,
  { labelKey: BreadcrumbLabelKey; icon: Icon }
> = {
  '/patients': { labelKey: 'commandPalette.items.patients', icon: UsersIcon },
  '/schedule': {
    labelKey: 'commandPalette.items.reservations',
    icon: CalendarIcon
  },
  '/reservations': {
    labelKey: 'commandPalette.items.reservations',
    icon: CalendarCheckIcon
  },
  '/sales': { labelKey: 'commandPalette.items.sales', icon: ChartLineUpIcon },
  '/reports': {
    labelKey: 'commandPalette.items.reports',
    icon: FileArrowDownIcon
  },
  '/branches': {
    labelKey: 'commandPalette.items.branches',
    icon: BuildingsIcon
  },
  '/staff': { labelKey: 'commandPalette.items.staff', icon: UsersIcon },
  '/profile': { labelKey: 'commandPalette.items.profile', icon: UserIcon },
  '/settings': { labelKey: 'commandPalette.items.settings', icon: GearIcon },
  '/clinic': { labelKey: 'commandPalette.items.clinic', icon: StethoscopeIcon },
  '/treatments': {
    labelKey: 'commandPalette.items.treatments',
    icon: PillIcon
  },
  '/allergies': {
    labelKey: 'commandPalette.items.allergies',
    icon: WarningDiamondIcon
  },
  '/medicines': { labelKey: 'commandPalette.items.medicines', icon: PillIcon },
  '/stock': { labelKey: 'commandPalette.items.stock', icon: PackageIcon },
  '/families': { labelKey: 'commandPalette.items.families', icon: UsersIcon },
  '/users': { labelKey: 'commandPalette.items.adminUsers', icon: UsersIcon }
};

type Translate = (
  key: BreadcrumbLabelKey | 'commandPalette.items.dashboard'
) => string;

function toTitleCase(value: string) {
  const spaced = value.replace(/[-_]+/g, ' ');

  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : spaced;
}

function routeItem(
  t: Translate,
  path: string,
  segment: string
): BreadcrumbItem {
  const meta = ROUTE_METADATA[path];

  return {
    href: path,
    label: meta ? t(meta.labelKey) : toTitleCase(segment),
    icon: meta?.icon ?? HouseIcon,
    isCurrent: false
  };
}

function isDetailPending(
  entityId: string,
  query: { isPending: boolean }
): boolean {
  return Boolean(entityId) && query.isPending;
}

function findStaffMemberName(
  members: StaffMemberRow[] | undefined,
  memberId: string
): string | null {
  if (!members?.length || !memberId) return null;

  return members.find((member) => member.memberId === memberId)?.user?.name ?? null;
}

function detailTrail(
  t: Translate,
  parent: BreadcrumbItem,
  pathname: string,
  entityId: string,
  name: string | null,
  fallbackKey: BreadcrumbLabelKey,
  icon: Icon,
  isLoading: boolean
): BreadcrumbItem[] {
  if (!entityId) return [{ ...parent, isCurrent: true }];

  return [
    parent,
    {
      href: pathname,
      label: name || t(fallbackKey),
      icon,
      isCurrent: true,
      isLoading
    }
  ];
}

function trimTrailingLoadingItems(items: BreadcrumbItem[]) {
  const next = [...items];
  while (next.length > 1 && next.at(-1)?.isLoading) next.pop();
  const last = next.length - 1;

  return next.map((item, i) => ({ ...item, isCurrent: i === last }));
}

export function useBreadcrumbs(): BreadcrumbsHook {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const direction = useDirection();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const normalizedPathname = normalizePathname(pathname);
  const segments = normalizedPathname.split('/').filter(Boolean);
  const [primarySegment = 'dashboard', detailId = ''] = segments;
  const primaryPath = `/${primarySegment}`;
  const hasDetail = segments.length > 1;
  const isPatientDetail = primarySegment === 'patients' && hasDetail;
  const isFamilyDetail = primarySegment === 'families' && hasDetail;
  const isStaffDetail = primarySegment === 'staff' && hasDetail;
  const isStockNew = normalizedPathname === '/stock/new';
  const isStockEdit = primarySegment === 'stock' && segments[2] === 'edit';

  const patientQuery = patientsHooks.useGetPatient(detailId, {
    enabled: isPatientDetail
  });
  const familyQuery = familiesHooks.useGetFamily(detailId, {
    enabled: isFamilyDetail
  });
  const staffQuery = staffHooks.useGetStaffMembers(undefined, {
    enabled: isStaffDetail
  });
  const stockQuery = stockHooks.useGetStockItem(detailId, {
    enabled: isStockEdit
  });

  const navigate = useCallback(
    (href: string) => {
      router.navigate({ to: href });
    },
    [router]
  );

  const items = useMemo(() => {
    let trail: BreadcrumbItem[];

    if (isDashboardPath(primaryPath)) {
      trail = [
        {
          href: '/',
          label: t('commandPalette.items.dashboard'),
          icon: HouseIcon,
          isCurrent: true
        }
      ];
    } else {
      const parent = routeItem(t, primaryPath, primarySegment);
      const stockParent = routeItem(t, '/stock', 'stock');

      if (isPatientDetail) {
        trail = detailTrail(
          t,
          parent,
          normalizedPathname,
          detailId,
          patientQuery.data?.fullName ?? null,
          'breadcrumbs.patient',
          UserIcon,
          isDetailPending(detailId, patientQuery)
        );
      } else if (isFamilyDetail) {
        trail = detailTrail(
          t,
          parent,
          normalizedPathname,
          detailId,
          familyQuery.data?.name ?? null,
          'breadcrumbs.family',
          UsersIcon,
          isDetailPending(detailId, familyQuery)
        );
      } else if (isStaffDetail) {
        const cachedMembers = queryClient.getQueryData<StaffMemberRow[]>(
          staffQueries.list(undefined).queryKey
        );
        const staffMemberName = findStaffMemberName(
          staffQuery.data ?? cachedMembers,
          detailId
        );

        trail = detailTrail(
          t,
          routeItem(t, '/staff', 'staff'),
          normalizedPathname,
          detailId,
          staffMemberName,
          'breadcrumbs.staffMember',
          UserIcon,
          isDetailPending(detailId, staffQuery)
        );
      } else if (isStockNew) {
        trail = [
          stockParent,
          {
            href: normalizedPathname,
            label: t('breadcrumbs.newStock'),
            icon: PackageIcon,
            isCurrent: true
          }
        ];
      } else if (isStockEdit) {
        trail = detailTrail(
          t,
          stockParent,
          normalizedPathname,
          detailId,
          stockQuery.data?.name ?? null,
          'breadcrumbs.editStock',
          PackageIcon,
          isDetailPending(detailId, stockQuery)
        );
      } else {
        trail = [{ ...parent, isCurrent: true }];
      }
    }

    return trimTrailingLoadingItems(trail);
  }, [
    detailId,
    familyQuery.data,
    familyQuery.isPending,
    isFamilyDetail,
    isPatientDetail,
    isStaffDetail,
    isStockEdit,
    isStockNew,
    normalizedPathname,
    patientQuery.data,
    patientQuery.isPending,
    primaryPath,
    primarySegment,
    queryClient,
    staffQuery.data,
    staffQuery.isPending,
    stockQuery.data,
    stockQuery.isPending,
    t
  ]);

  return {
    items,
    direction,
    navigate
  };
}
