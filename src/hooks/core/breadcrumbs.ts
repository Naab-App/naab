import {
  BuildingsIcon,
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  HouseIcon,
  type Icon,
  PackageIcon,
  StethoscopeIcon,
  ToothIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { useDirection } from '@/hooks/common';

interface BreadcrumbItem {
  href: string;
  label: string;
  icon: Icon;
  isCurrent: boolean;
}

interface BreadcrumbsHook {
  items: BreadcrumbItem[];
  direction: 'ltr' | 'rtl';
  navigate: (href: string) => void;
}

type BreadcrumbLabelKey =
  | 'commandPalette.items.patients'
  | 'commandPalette.items.appointments'
  | 'commandPalette.items.dentists'
  | 'commandPalette.items.reservations'
  | 'commandPalette.items.sales'
  | 'commandPalette.items.branches'
  | 'commandPalette.items.staff'
  | 'commandPalette.items.profile'
  | 'commandPalette.items.settings'
  | 'commandPalette.items.clinic'
  | 'commandPalette.items.stock'
  | 'breadcrumbs.treatmentPlan'
  | 'breadcrumbs.patient'
  | 'breadcrumbs.newStock'
  | 'breadcrumbs.editStock';

const ROUTE_METADATA: Record<
  string,
  { labelKey: BreadcrumbLabelKey; icon: Icon }
> = {
  '/patients': {
    labelKey: 'commandPalette.items.patients',
    icon: UsersIcon
  },
  '/appointments': {
    labelKey: 'commandPalette.items.appointments',
    icon: CalendarIcon
  },
  '/dentists': {
    labelKey: 'commandPalette.items.dentists',
    icon: StethoscopeIcon
  },
  '/reservations': {
    labelKey: 'commandPalette.items.reservations',
    icon: CalendarCheckIcon
  },
  '/sales': {
    labelKey: 'commandPalette.items.sales',
    icon: ChartLineUpIcon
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
  '/treatment-plan': {
    labelKey: 'breadcrumbs.treatmentPlan',
    icon: ToothIcon
  },
  '/stock': {
    labelKey: 'commandPalette.items.stock',
    icon: PackageIcon
  },
  '/stock/new': {
    labelKey: 'breadcrumbs.newStock',
    icon: PackageIcon
  }
};

function normalizePathname(pathname: string) {
  if (pathname === '/') return '/dashboard';
  return pathname.replace(/\/+$/, '');
}

function toTitleCase(value: string) {
  const spaced = value.replace(/[-_]+/g, ' ');
  if (!spaced) return spaced;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function useBreadcrumbs(): BreadcrumbsHook {
  const router = useRouter();
  const queryClient = useQueryClient();
  const translation = useTranslation();
  const direction = useDirection();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const location = useRouterState({
    select: (state) => state.location
  });

  const normalizedPathname = normalizePathname(currentPathname);
  const segments = normalizedPathname.split('/').filter(Boolean);
  const primarySegment = segments[0] || 'dashboard';
  const primaryPath = `/${primarySegment}`;
  const hasDetailSegment = segments.length > 1;
  const isPatientDetail = primarySegment === 'patients' && hasDetailSegment;
  const isTreatmentPlan = primarySegment === 'treatment-plan' && hasDetailSegment;
  const isStockNew = normalizedPathname === '/stock/new';
  const isStockEdit =
    primarySegment === 'stock' &&
    segments.length === 3 &&
    segments[2] === 'edit';

  const metadata = ROUTE_METADATA[primaryPath];
  const patientsMetadata = ROUTE_METADATA['/patients'];

  const getPatientName = (): string | null => {
    const state = location.state as
      | { loaderData?: { patientData?: { firstName?: string; lastName?: string } } }
      | undefined;
    const loaderData = state?.loaderData;
    if (loaderData?.patientData?.firstName || loaderData?.patientData?.lastName) {
      return `${loaderData.patientData.firstName || ''} ${loaderData.patientData.lastName || ''}`.trim();
    }
    return null;
  };

  const getStockItemName = (): string | null => {
    const stockId = segments[1];
    if (!stockId) return null;
    const stockData = queryClient.getQueryData<{ name: string }>([
      'stock',
      stockId
    ]);
    return stockData?.name || null;
  };

  const getTreatmentPlanTitle = (): string | null => {
    const state = location.state as
      | {
          loaderData?: {
            treatmentPlanData?: { title?: string };
            isNewPlan?: boolean;
          };
        }
      | undefined;
    const loaderData = state?.loaderData;
    if (loaderData?.isNewPlan) {
      return translation.t('treatmentPlanPage.createTitle');
    }
    return loaderData?.treatmentPlanData?.title || null;
  };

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
      const patientName = getPatientName();
      return [
        primaryItem,
        {
          href: normalizedPathname,
          label: patientName || translation.t('breadcrumbs.patient'),
          icon: UserIcon,
          isCurrent: true
        }
      ];
    }

    if (isTreatmentPlan) {
      const patientsItem: BreadcrumbItem = {
        href: '/patients',
        label: patientsMetadata
          ? translation.t(patientsMetadata.labelKey)
          : translation.t('commandPalette.items.patients'),
        icon: patientsMetadata ? patientsMetadata.icon : UsersIcon,
        isCurrent: false
      };

      const treatmentPlanTitle = getTreatmentPlanTitle();
      const patientName = getPatientName();

      return [
        patientsItem,
        {
          href: normalizedPathname,
          label:
            treatmentPlanTitle ||
            patientName ||
            (metadata
              ? translation.t(metadata.labelKey)
              : translation.t('breadcrumbs.treatmentPlan')),
          icon: ToothIcon,
          isCurrent: true
        }
      ];
    }

    if (isStockNew) {
      const stockItem: BreadcrumbItem = {
        href: '/stock',
        label: metadata
          ? translation.t(metadata.labelKey)
          : translation.t('commandPalette.items.stock'),
        icon: metadata ? metadata.icon : PackageIcon,
        isCurrent: false
      };

      return [
        stockItem,
        {
          href: normalizedPathname,
          label: translation.t('breadcrumbs.newStock'),
          icon: PackageIcon,
          isCurrent: true
        }
      ];
    }

    if (isStockEdit) {
      const stockItemName = getStockItemName();
      const stockItem: BreadcrumbItem = {
        href: '/stock',
        label: metadata
          ? translation.t(metadata.labelKey)
          : translation.t('commandPalette.items.stock'),
        icon: metadata ? metadata.icon : PackageIcon,
        isCurrent: false
      };

      return [
        stockItem,
        {
          href: normalizedPathname,
          label:
            stockItemName || translation.t('breadcrumbs.editStock'),
          icon: PackageIcon,
          isCurrent: true
        }
      ];
    }

    return [{ ...primaryItem, isCurrent: true }];
  };

  const items = buildItems();
  const navigate = (href: string) => router.navigate({ to: href });

  return {
    items,
    direction,
    navigate
  };
}
