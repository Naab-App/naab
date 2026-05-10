import type { PermissionRequirement } from '@/@types/common/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
import type { EntityActionType } from '@/hooks/core/entity-actions';

export type Route = FileRouteTypes['fullPaths'];

export type CommandPaletteGroupId = 'navigation';

export interface CommandPaletteItem {
  id: string;
  labelKey: string;
  icon: Icon;
  keywords?: string[];
  keywordsKey?: string;
  to?: Route;
  onSelect?: () => void;
  onOpenSubLevel?: () => void;
  onPrefetch?: () => void;
  closeOnSelect?: boolean;
  permissionRequirement?: PermissionRequirement;
}

export interface CommandPaletteGroup {
  id: CommandPaletteGroupId | string;
  labelKey: string;
  items: CommandPaletteItem[];
}

export interface EntityListNavItem {
  id: string;
  entityType: EntityActionType;
  labelKey: string;
  groupLabelKey: string;
  icon: Icon;
  keywordsKey: string;
  to: Route;
}
