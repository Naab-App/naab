import { api } from '@/api';
import type { ListClinicStaffResponse } from '@/api/clinics/types';
import type { PatientResponse } from '@/api/patients/types';
import type { StockItemResponse } from '@/api/stock/types';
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
import type { QueryClient } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/hooks/common/use-direction';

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
  | 'commandPalette.items.prescriptions'
  | 'commandPalette.items.stock'
  | 'commandPalette.items.families'
  | 'breadcrumbs.patient'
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
    labelKey: 'commandPalette.items.prescriptions',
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
  }
};

interface ResolvedName {
  name: string | null;
  isLoading: boolean;
}

function resolvePatientName(
  queryClient: QueryClient,
  patientId: string
): ResolvedName {
  const patientData = queryClient.getQueryData<PatientResponse>(
    api.patients.keys.detail(patientId)
  );
  if (!patientData) return { name: null, isLoading: true };

  return { name: patientData.fullName || null, isLoading: false };
}

function resolveStockItemName(
  queryClient: QueryClient,
  stockId: string
): ResolvedName {
  const stockData = queryClient.getQueryData<StockItemResponse>(
    api.stock.keys.detail(stockId)
  );
  if (!stockData) return { name: null, isLoading: true };

  return { name: stockData.name || null, isLoading: false };
}

function resolveStaffMemberName(
  queryClient: QueryClient,
  memberId: string
): ResolvedName {
  const allStaffQueries = queryClient.getQueriesData<ListClinicStaffResponse>({
    queryKey: api.clinics.keys.staff()
  });
  for (const [, data] of allStaffQueries) {
    if (!data?.members) continue;
    const member = data.members.find((m) => m.id === memberId);
    if (member) return { name: member.user.name, isLoading: false };
  }

  return { name: null, isLoading: true };
}

function normalizePathname(pathname: string) {
  if (pathname === '/') return '/dashboard';

  return pathname.replace(/\/+$/, '');
}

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
  const queryClient = useQueryClient();
  const translation = useTranslation();
  const direction = useDirection();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const normalizedPathname = normalizePathname(currentPathname);
  const segments = normalizedPathname.split('/').filter(Boolean);
  const primarySegment = segments[0] || 'dashboard';
  const primaryPath = `/${primarySegment}`;
  const hasDetailSegment = segments.length > 1;
  const isPatientDetail = primarySegment === 'patients' && hasDetailSegment;
  const isStaffDetail = primarySegment === 'staff' && hasDetailSegment;
  const isStockNew = normalizedPathname === '/stock/new';
  const isStockEdit =
    primarySegment === 'stock' &&
    segments.length === 3 &&
    segments[2] === 'edit';

  const metadata = ROUTE_METADATA[primaryPath];

  const buildItems = (): BreadcrumbItem[] => {
    if (primaryPath === '/dashboard') {
      return [
        {
          href: '/dashboard',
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
      const patient = resolvePatientName(queryClient, patientId);

      return [
        primaryItem,
        {
          href: normalizedPathname,
          label: patient.name || translation.t('breadcrumbs.patient'),
          icon: UserIcon,
          isCurrent: true,
          isLoading: patient.isLoading
        }
      ];
    }

    if (isStaffDetail) {
      const memberId = segments[1];
      if (!memberId) return [{ ...primaryItem, isCurrent: true }];

      const staffMetadata = ROUTE_METADATA['/staff'];
      const member = resolveStaffMemberName(queryClient, memberId);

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
          label: member.name || translation.t('breadcrumbs.staffMember'),
          icon: UserIcon,
          isCurrent: true,
          isLoading: member.isLoading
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
      const stockItem = resolveStockItemName(queryClient, stockId);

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
          label: stockItem.name || translation.t('breadcrumbs.editStock'),
          icon: PackageIcon,
          isCurrent: true,
          isLoading: stockItem.isLoading
        }
      ];
    }

    return [{ ...primaryItem, isCurrent: true }];
  };

  const items = trimTrailingLoadingItems(buildItems());
  const navigate = (href: string) => router.navigate({ to: href });
  const prefetch = (href: string) => {
    void router.preloadRoute({ to: href }).catch(() => undefined);
  };

  return {
    items,
    direction,
    navigate,
    prefetch
  };
}
