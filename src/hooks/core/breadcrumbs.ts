import {
  BankIcon,
  BuildingsIcon,
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  HouseIcon,
  type Icon,
  StethoscopeIcon,
  ToothIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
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
  | 'commandPalette.items.treasury'
  | 'treatmentPlanPage.breadcrumb.treatmentPlan'
  | 'patientDetail.breadcrumb';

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
  '/treasury': {
    labelKey: 'commandPalette.items.treasury',
    icon: BankIcon
  },
  '/treatment-plan': {
    labelKey: 'treatmentPlanPage.breadcrumb.treatmentPlan',
    icon: ToothIcon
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

  const dashboardItem: BreadcrumbItem = {
    href: '/dashboard',
    label: translation.t('commandPalette.items.dashboard'),
    icon: HouseIcon,
    isCurrent: primaryPath === '/dashboard'
  };

  const metadata = ROUTE_METADATA[primaryPath];

  const buildItems = (): BreadcrumbItem[] => {
    if (primaryPath === '/dashboard') {
      return [dashboardItem];
    }

    const primaryItem: BreadcrumbItem = {
      href: primaryPath,
      label: metadata
        ? translation.t(metadata.labelKey)
        : toTitleCase(primarySegment),
      icon: metadata ? metadata.icon : HouseIcon,
      isCurrent: !hasDetailSegment
    };

    if (isPatientDetail) {
      return [
        dashboardItem,
        primaryItem,
        {
          href: normalizedPathname,
          label: translation.t('patientDetail.breadcrumb'),
          icon: UserIcon,
          isCurrent: true
        }
      ];
    }

    return [dashboardItem, primaryItem];
  };

  const items = buildItems();
  const navigate = (href: string) => router.navigate({ to: href });

  return {
    items,
    direction,
    navigate
  };
}
