import type { EntityActionType } from '@/hooks/core/entity-actions';
import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';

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
  closeOnSelect?: boolean;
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
