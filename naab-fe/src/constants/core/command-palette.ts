import type { PermissionRequirement } from '@/@types/common/permissions';
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
  EntityListNavItem
} from '@/@types/core/constants/command-palette';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  FileArrowDownIcon,
  GearIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  PackageIcon,
  PillIcon,
  PrescriptionIcon,
  StethoscopeIcon,
  UsersIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';
import type { EntityActionType } from '@/hooks/core/entity-actions';

export type {
  CommandPaletteGroup,
  CommandPaletteItem,
  EntityListNavItem
} from '@/@types/core/constants/command-palette';

type Route = FileRouteTypes['fullPaths'];

function paletteItemKeys(segment: string) {
  return {
    labelKey: `commandPalette.items.${segment}`,
    keywordsKey: `commandPalette.keywords.${segment}`
  };
}

function entityListItem(
  entityType: EntityActionType,
  icon: Icon
): EntityListNavItem {
  return {
    id: `navigation.${entityType}`,
    entityType,
    groupLabelKey: `commandPalette.groups.${entityType}`,
    icon,
    to: `/${entityType}` as Route,
    ...paletteItemKeys(entityType)
  };
}

function navItem(
  id: string,
  icon: Icon,
  to: Route,
  permissionRequirement?: PermissionRequirement
): CommandPaletteItem {
  const segment = id.slice('navigation.'.length);

  return {
    id,
    icon,
    to,
    ...paletteItemKeys(segment),
    ...(permissionRequirement !== undefined ? { permissionRequirement } : {})
  };
}

const ENTITY_NAV_ENTRIES = [
  ['branches', BuildingsIcon],
  ['reports', FileArrowDownIcon],
  ['treatments', PillIcon],
  ['medicines', PrescriptionIcon],
  ['stock', PackageIcon],
  ['allergies', WarningDiamondIcon]
] as const satisfies ReadonlyArray<readonly [EntityActionType, Icon]>;

export const ENTITY_LIST_NAV_ITEMS: EntityListNavItem[] =
  ENTITY_NAV_ENTRIES.map(([entityType, icon]) =>
    entityListItem(entityType, icon)
  );

export const COMMAND_PALETTE_GROUPS: CommandPaletteGroup[] = [
  {
    id: 'navigation',
    labelKey: 'commandPalette.groups.navigation',
    items: [
      navItem('navigation.dashboard', HouseIcon, '/'),
      navItem('navigation.patients', UsersIcon, '/patients'),
      navItem('navigation.staff', IdentificationBadgeIcon, '/staff'),
      navItem('navigation.branches', BuildingsIcon, '/branches'),
      navItem(
        'navigation.reservations',
        CalendarCheckIcon,
        '/reservations',
        VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT
      ),
      navItem(
        'navigation.sales',
        ChartLineUpIcon,
        '/sales',
        INVOICES_VIEW_REQUIREMENT
      ),
      navItem('navigation.reports', FileArrowDownIcon, '/reports'),
      navItem('navigation.treatments', PillIcon, '/treatments'),
      navItem('navigation.medicines', PrescriptionIcon, '/medicines'),
      navItem('navigation.stock', PackageIcon, '/stock'),
      navItem('navigation.allergies', WarningDiamondIcon, '/allergies', {
        permission: PERMISSIONS.ALLERGIES_READ
      }),
      navItem('navigation.clinic', StethoscopeIcon, '/clinic', {
        permission: PERMISSIONS.CLINIC_READ
      }),
      navItem('navigation.settings', GearIcon, '/settings')
    ]
  }
];
