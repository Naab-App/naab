import { useMemo } from 'react';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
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
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/hooks/common/direction';
import { isDashboardPath, normalizePathname } from '@/utils/core/pathname';

export interface BreadcrumbItem {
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
  prefetch: (href: string) => void;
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
  '/patients': {
    labelKey: 'commandPalette.items.patients',
    icon: UsersIcon
  },
  '/schedule': {
    labelKey: 'commandPalette.items.reservations',
    icon: CalendarIcon
  },
  '/reservations': {
    labelKey: 'commandPalette.items.reservations',
    icon: CalendarCheckIcon
  },
  '/sales': {
    labelKey: 'commandPalette.items.sales',
    icon: ChartLineUpIcon
  },
  '/reports': {
    labelKey: 'commandPalette.items.reports',
    icon: FileArrowDownIcon
  },
  '/branches': {
    labelKey: 'commandPalette.items.branches',
    icon: BuildingsIcon
  },
  '/staff': {
    labelKey: 'commandPalette.items.staff',
    icon: UsersIcon
  },
  '/profile': {
    labelKey: 'commandPalette.items.profile',
    icon: UserIcon
  },
  '/settings': {
    labelKey: 'commandPalette.items.settings',
    icon: GearIcon
  },
  '/clinic': {
    labelKey: 'commandPalette.items.clinic',
    icon: StethoscopeIcon
  },
  '/treatments': {
    labelKey: 'commandPalette.items.treatments',
    icon: PillIcon
  },
  '/allergies': {
    labelKey: 'commandPalette.items.allergies',
    icon: WarningDiamondIcon
  },
  '/medicines': {
    labelKey: 'commandPalette.items.medicines',
    icon: PillIcon
  },
  '/stock': {
    labelKey: 'commandPalette.items.stock',
    icon: PackageIcon
  },
  '/stock/new': {
    labelKey: 'breadcrumbs.newStock',
    icon: PackageIcon
  },
  '/families': {
    labelKey: 'commandPalette.items.families',
    icon: UsersIcon
  },
  '/users': {
    labelKey: 'commandPalette.items.adminUsers',
    icon: UsersIcon
  }
};

function toTitleCase(value: string) {
  const spaced = value.replace(/[-_]+/g, ' ');
  if (!spaced) return spaced;

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function trimTrailingLoadingItems(items: BreadcrumbItem[]): BreadcrumbItem[] {
  const nextItems = [...items];

  while (nextItems.length > 1 && nextItems[nextItems.length - 1]?.isLoading) {
    nextItems.pop();
  }

  return nextItems.map((item, index) => ({
    ...item,
    isCurrent: index === nextItems.length - 1
  }));
}

export function useBreadcrumbs(): BreadcrumbsHook {
  const router = useRouter();
  const translation = useTranslation();
  const direction = useDirection();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const normalizedPathname = normalizePathname(currentPathname);
  const segments = normalizedPathname.split('/').filter((v) => !!v);
  const primarySegment = segments[0] || 'dashboard';
  const primaryPath = `/${primarySegment}`;
  const hasDetailSegment = segments.length > 1;
  const isPatientDetail = primarySegment === 'patients' && hasDetailSegment;
  const isFamilyDetail = primarySegment === 'families' && hasDetailSegment;
  const isStaffDetail = primarySegment === 'staff' && hasDetailSegment;
  const isStockNew = normalizedPathname === '/stock/new';
  const isStockEdit =
    primarySegment === 'stock' &&
    segments.length === 3 &&
    segments[2] === 'edit';

  const breadcrumbPatientId = isPatientDetail && segments[1] ? segments[1] : '';
  const familyId = isFamilyDetail && segments[1] ? segments[1] : '';
  const staffMemberId = isStaffDetail && segments[1] ? segments[1] : '';
  const stockEditId = isStockEdit && segments[1] ? segments[1] : '';

  const patientBreadcrumbQuery = patientsHooks.useGetPatient(
    breadcrumbPatientId,
    {
      enabled: isPatientDetail
    }
  );
  const patientBreadcrumbData = patientBreadcrumbQuery.data;

  const familyBreadcrumbQuery = familiesHooks.useGetFamily(familyId, {
    enabled: isFamilyDetail
  });
  const familyBreadcrumbData = familyBreadcrumbQuery.data;

  const clinicMembersQuery = staffHooks.useGetStaffMembers(undefined, {
    enabled: isStaffDetail
  });
  const clinicMembers = clinicMembersQuery.data;
  const staffMemberName = useMemo(() => {
    if (!staffMemberId || !clinicMembers) {
      return null;
    }
    const row = clinicMembers.find((m) => m.memberId === staffMemberId);

    return row?.user?.name ?? null;
  }, [clinicMembers, staffMemberId]);
  const isStaffMemberLoading = isStaffDetail && clinicMembersQuery.isPending;

  const stockItemQuery = stockHooks.useGetStockItem(stockEditId, {
    enabled: isStockEdit
  });
  const stockEditName = stockItemQuery.data?.name ?? null;
  const isStockItemLoading = !!stockEditId && stockItemQuery.isPending;

  const metadata = ROUTE_METADATA[primaryPath];

  const buildItems = (): BreadcrumbItem[] => {
    if (isDashboardPath(primaryPath)) {
      return [
        {
          href: '/',
          label: translation.t('commandPalette.items.dashboard'),
          icon: HouseIcon,
          isCurrent: true
        }
      ];
    }

    const primaryItem: BreadcrumbItem = {
      href: primaryPath,
      label: metadata
        ? translation.t(metadata.labelKey)
        : toTitleCase(primarySegment),
      icon: metadata ? metadata.icon : HouseIcon,
      isCurrent: false
    };

    if (isPatientDetail) {
      const patientId = segments[1];
      if (!patientId) return [{ ...primaryItem, isCurrent: true }];
      const name = patientBreadcrumbData?.fullName ?? null;
      const isLoading =
        !!breadcrumbPatientId && patientBreadcrumbData === undefined;

      return [
        primaryItem,
        {
          href: normalizedPathname,
          label: name || translation.t('breadcrumbs.patient'),
          icon: UserIcon,
          isCurrent: true,
          isLoading
        }
      ];
    }

    if (isFamilyDetail) {
      const currentFamilyId = segments[1];
      if (!currentFamilyId) return [{ ...primaryItem, isCurrent: true }];
      const name = familyBreadcrumbData?.name ?? null;
      const isLoading = !!familyId && familyBreadcrumbData === undefined;

      return [
        primaryItem,
        {
          href: normalizedPathname,
          label: name || translation.t('breadcrumbs.family'),
          icon: UsersIcon,
          isCurrent: true,
          isLoading
        }
      ];
    }

    if (isStaffDetail) {
      const memberId = segments[1];
      if (!memberId) return [{ ...primaryItem, isCurrent: true }];

      const staffMetadata = ROUTE_METADATA['/staff'];

      return [
        {
          href: '/staff',
          label: staffMetadata
            ? translation.t(staffMetadata.labelKey)
            : translation.t('commandPalette.items.staff'),
          icon: staffMetadata ? staffMetadata.icon : UsersIcon,
          isCurrent: false
        },
        {
          href: normalizedPathname,
          label: staffMemberName || translation.t('breadcrumbs.staffMember'),
          icon: UserIcon,
          isCurrent: true,
          isLoading: isStaffMemberLoading
        }
      ];
    }

    if (isStockNew) {
      const stockMetadata = ROUTE_METADATA['/stock'];

      return [
        {
          href: '/stock',
          label: stockMetadata
            ? translation.t(stockMetadata.labelKey)
            : translation.t('commandPalette.items.stock'),
          icon: stockMetadata ? stockMetadata.icon : PackageIcon,
          isCurrent: false
        },
        {
          href: normalizedPathname,
          label: translation.t('breadcrumbs.newStock'),
          icon: PackageIcon,
          isCurrent: true
        }
      ];
    }

    if (isStockEdit) {
      const stockId = segments[1];
      if (!stockId) return [{ ...primaryItem, isCurrent: true }];

      const stockMetadata = ROUTE_METADATA['/stock'];

      return [
        {
          href: '/stock',
          label: stockMetadata
            ? translation.t(stockMetadata.labelKey)
            : translation.t('commandPalette.items.stock'),
          icon: stockMetadata ? stockMetadata.icon : PackageIcon,
          isCurrent: false
        },
        {
          href: normalizedPathname,
          label: stockEditName || translation.t('breadcrumbs.editStock'),
          icon: PackageIcon,
          isCurrent: true,
          isLoading: isStockItemLoading
        }
      ];
    }

    return [{ ...primaryItem, isCurrent: true }];
  };

  const items = trimTrailingLoadingItems(buildItems());
  const navigate = (href: string) => router.navigate({ to: href });
  const prefetch = (_href: string) => undefined;

  return {
    items,
    direction,
    navigate,
    prefetch
  };
}
