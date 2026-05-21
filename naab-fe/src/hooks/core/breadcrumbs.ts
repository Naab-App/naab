import { useMemo } from 'react';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyResponse } from '@/lib/convex/data/families/types';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type { PatientResponse } from '@/lib/convex/data/patients/types';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import type { StaffMemberRow } from '@/lib/convex/data/staff/types';
import { hooks as stockHooks } from '@/lib/convex/data/stock';
import type { StockItemResponse } from '@/lib/convex/data/stock/types';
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
  '/stock/new': { labelKey: 'breadcrumbs.newStock', icon: PackageIcon },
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

  const staffMemberName = useMemo(() => {
    if (!isStaffDetail || !detailId) return null;

    return (
      (staffQuery.data as StaffMemberRow[] | undefined)?.find(
        (member) => member.memberId === detailId
      )?.user?.name ?? null
    );
  }, [detailId, isStaffDetail, staffQuery.data]);

  const items = useMemo(() => {
    if (isDashboardPath(primaryPath)) {
      return [
        {
          href: '/',
          label: t('commandPalette.items.dashboard'),
          icon: HouseIcon,
          isCurrent: true
        }
      ];
    }

    const parent = routeItem(t, primaryPath, primarySegment);
    const stockParent = routeItem(t, '/stock', 'stock');

    if (isPatientDetail) {
      return detailTrail(
        t,
        parent,
        normalizedPathname,
        detailId,
        (patientQuery.data as PatientResponse | undefined)?.fullName ?? null,
        'breadcrumbs.patient',
        UserIcon,
        !!detailId && patientQuery.data === undefined
      );
    }
    if (isFamilyDetail) {
      return detailTrail(
        t,
        parent,
        normalizedPathname,
        detailId,
        (familyQuery.data as FamilyResponse | undefined)?.name ?? null,
        'breadcrumbs.family',
        UsersIcon,
        !!detailId && familyQuery.data === undefined
      );
    }
    if (isStaffDetail) {
      return detailTrail(
        t,
        routeItem(t, '/staff', 'staff'),
        normalizedPathname,
        detailId,
        staffMemberName,
        'breadcrumbs.staffMember',
        UserIcon,
        isStaffDetail && staffQuery.isPending
      );
    }
    if (isStockNew) {
      return [
        stockParent,
        {
          href: normalizedPathname,
          label: t('breadcrumbs.newStock'),
          icon: PackageIcon,
          isCurrent: true
        }
      ];
    }
    if (isStockEdit) {
      return detailTrail(
        t,
        stockParent,
        normalizedPathname,
        detailId,
        (stockQuery.data as StockItemResponse | undefined)?.name ?? null,
        'breadcrumbs.editStock',
        PackageIcon,
        !!detailId && stockQuery.isPending
      );
    }

    return [{ ...parent, isCurrent: true }];
  }, [
    detailId,
    familyQuery.data,
    isFamilyDetail,
    isPatientDetail,
    isStaffDetail,
    isStockEdit,
    isStockNew,
    normalizedPathname,
    patientQuery.data,
    primaryPath,
    primarySegment,
    staffMemberName,
    staffQuery.isPending,
    stockQuery.data,
    stockQuery.isPending,
    t
  ]);

  return {
    items: trimTrailingLoadingItems(items),
    direction,
    navigate: (href) => router.navigate({ to: href })
  };
}
