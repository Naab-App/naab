import { useMemo } from 'react';
import type { CommandPaletteEntityListLevel } from '@/@types/core/command-palette';
import { api } from '@/api';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { normalizeQuery } from '@/utils/core/command-palette';

interface EntityListItem {
  id: string;
  name: string;
}

interface EntityListDataResult {
  items: EntityListItem[];
  isFetching: boolean;
}

function useEntityListData(
  entityType: EntityActionType | null
): EntityListDataResult {
  const branchesQuery = api.branches.hooks.useGetBranches(undefined, {
    enabled: entityType === 'branches'
  });

  const treatmentsQuery = api.treatments.hooks.useGetTreatments(undefined, {
    enabled: entityType === 'treatments'
  });

  const allergiesQuery = api.allergies.hooks.useGetAllergies(undefined, {
    enabled: entityType === 'allergies'
  });

  const stockQuery = api.stock.hooks.useGetStockItems(undefined, {
    enabled: entityType === 'stock'
  });

  const exportsQuery = api.exports.hooks.useGetExports(undefined, {
    enabled: entityType === 'reports'
  });

  const templatesQuery = api.prescriptionTemplates.hooks.useGetTemplates(
    { limit: 100 },
    { enabled: entityType === 'medicines' }
  );

  return useMemo(() => {
    switch (entityType) {
      case 'branches':
        return {
          items:
            branchesQuery.data?.data?.map((b) => ({
              id: b.id,
              name: b.name
            })) ?? [],
          isFetching: branchesQuery.isFetching
        };
      case 'treatments':
        return {
          items:
            treatmentsQuery.data?.data?.map((t) => ({
              id: t.id,
              name: t.name
            })) ?? [],
          isFetching: treatmentsQuery.isFetching
        };
      case 'allergies':
        return {
          items:
            allergiesQuery.data?.data?.map((a) => ({
              id: a.id,
              name: a.name
            })) ?? [],
          isFetching: allergiesQuery.isFetching
        };
      case 'stock':
        return {
          items:
            stockQuery.data?.data?.map((s) => ({
              id: s.id,
              name: s.name
            })) ?? [],
          isFetching: stockQuery.isFetching
        };
      case 'reports':
        return {
          items:
            exportsQuery.data?.data?.map((e) => ({
              id: e.id,
              name: e.fileName ?? `${e.entityType} - ${e.format}`
            })) ?? [],
          isFetching: exportsQuery.isFetching
        };
      case 'medicines':
        return {
          items:
            templatesQuery.data?.data?.map((t) => ({
              id: t.id,
              name: t.name
            })) ?? [],
          isFetching: templatesQuery.isFetching
        };
      default:
        return { items: [], isFetching: false };
    }
  }, [
    entityType,
    branchesQuery.data,
    branchesQuery.isFetching,
    treatmentsQuery.data,
    treatmentsQuery.isFetching,
    allergiesQuery.data,
    allergiesQuery.isFetching,
    stockQuery.data,
    stockQuery.isFetching,
    exportsQuery.data,
    exportsQuery.isFetching,
    templatesQuery.data,
    templatesQuery.isFetching
  ]);
}

export interface EntityListResult {
  items: CommandPaletteItem[];
  isFetching: boolean;
}

export function useCommandPaletteEntityList(
  currentLevel: CommandPaletteEntityListLevel | null,
  close: () => void
): EntityListResult {
  const entityType = currentLevel?.entityType ?? null;
  const { items: rawItems, isFetching } = useEntityListData(entityType);
  const entityActions = useEntityActions(entityType ?? 'branches');

  const items = useMemo<CommandPaletteItem[]>(() => {
    if (!currentLevel || !entityType) return [];

    const navItem = ENTITY_LIST_NAV_ITEMS.find(
      (n) => n.entityType === entityType
    );
    if (!navItem) return [];

    const query = normalizeQuery(currentLevel.query);
    const filtered = query.length
      ? rawItems.filter((item) => normalizeQuery(item.name).includes(query))
      : rawItems;

    return filtered.map((item) => ({
      id: `${entityType}.${item.id}`,
      labelKey: item.name,
      icon: navItem.icon,
      keywords: [item.name],
      onSelect: () => {
        close();
        entityActions.click(item);
      },
      onPrefetch: () => {
        entityActions.prefetch(item);
      }
    }));
  }, [currentLevel, entityType, rawItems, entityActions, close]);

  return { items, isFetching };
}

const GLOBAL_SEARCH_LIMIT = 5;

interface GlobalEntitySearchResult {
  groups: CommandPaletteGroup[];
  isFetching: boolean;
}

export function useGlobalEntitySearch(
  query: string,
  enabled: boolean,
  close: () => void
): GlobalEntitySearchResult {
  const branchesQuery = api.branches.hooks.useGetBranches(undefined, {
    enabled
  });
  const treatmentsQuery = api.treatments.hooks.useGetTreatments(undefined, {
    enabled
  });
  const allergiesQuery = api.allergies.hooks.useGetAllergies(undefined, {
    enabled
  });
  const stockQuery = api.stock.hooks.useGetStockItems(undefined, {
    enabled
  });
  const templatesQuery = api.prescriptionTemplates.hooks.useGetTemplates(
    { limit: 100 },
    { enabled }
  );

  const branchActions = useEntityActions('branches');
  const treatmentActions = useEntityActions('treatments');
  const allergyActions = useEntityActions('allergies');
  const stockActions = useEntityActions('stock');
  const medicineActions = useEntityActions('medicines');

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    if (!enabled || !query) return [];

    const normalized = normalizeQuery(query);
    if (!normalized.length) return [];

    const result: CommandPaletteGroup[] = [];

    const entitySources: {
      entityType: EntityActionType;
      items: EntityListItem[];
      actions: {
        click: (item: EntityListItem) => void;
        prefetch: (item: EntityListItem) => void;
      };
    }[] = [
      {
        entityType: 'branches',
        items:
          branchesQuery.data?.data?.map((b) => ({ id: b.id, name: b.name })) ??
          [],
        actions: branchActions
      },
      {
        entityType: 'treatments',
        items:
          treatmentsQuery.data?.data?.map((t) => ({
            id: t.id,
            name: t.name
          })) ?? [],
        actions: treatmentActions
      },
      {
        entityType: 'allergies',
        items:
          allergiesQuery.data?.data?.map((a) => ({ id: a.id, name: a.name })) ??
          [],
        actions: allergyActions
      },
      {
        entityType: 'stock',
        items:
          stockQuery.data?.data?.map((s) => ({ id: s.id, name: s.name })) ?? [],
        actions: stockActions
      },
      {
        entityType: 'medicines',
        items:
          templatesQuery.data?.data?.map((t) => ({ id: t.id, name: t.name })) ??
          [],
        actions: medicineActions
      }
    ];

    for (const source of entitySources) {
      const navItem = ENTITY_LIST_NAV_ITEMS.find(
        (n) => n.entityType === source.entityType
      );
      if (!navItem) continue;

      const filtered = source.items
        .filter((item) => normalizeQuery(item.name).includes(normalized))
        .slice(0, GLOBAL_SEARCH_LIMIT);

      if (filtered.length === 0) continue;

      const items: CommandPaletteItem[] = filtered.map((item) => ({
        id: `globalSearch.${source.entityType}.${item.id}`,
        labelKey: item.name,
        icon: navItem.icon,
        keywords: [item.name],
        onSelect: () => {
          close();
          source.actions.click(item);
        },
        onPrefetch: () => {
          source.actions.prefetch(item);
        }
      }));

      result.push({
        id: `globalSearch.${source.entityType}`,
        labelKey: navItem.groupLabelKey,
        items
      });
    }

    return result;
  }, [
    enabled,
    query,
    branchesQuery.data,
    treatmentsQuery.data,
    allergiesQuery.data,
    stockQuery.data,
    templatesQuery.data,
    branchActions,
    treatmentActions,
    allergyActions,
    stockActions,
    medicineActions,
    close
  ]);

  const isFetching =
    enabled &&
    (branchesQuery.isFetching ||
      treatmentsQuery.isFetching ||
      allergiesQuery.isFetching ||
      stockQuery.isFetching ||
      templatesQuery.isFetching);

  return { groups, isFetching };
}
