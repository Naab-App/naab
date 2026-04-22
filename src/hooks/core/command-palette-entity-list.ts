import { useMemo } from 'react';
import type { CommandPaletteEntityListLevel } from '@/@types/core/command-palette';
import {
  type ConvexCommandPaletteUnifiedEntitySearchResult,
  api as convexApi
} from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from 'convex/react';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import { useConvexExportJobs } from '@/hooks/common/convex-reports';
import { useConvexMedicinesList } from '@/hooks/common/convex-medicines';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import type { CommandPalettePatientSummary } from '@/utils/core/command-palette-item-builders';
import { normalizeQuery } from '@/utils/core/command-palette';
import type { StockItemListItem } from '@/lib/domain-types/stock';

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
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const clinicId = activeClinic?.id;
  const canQuery = !convexAuthedQuerySkip && Boolean(clinicId);

  const branches = useQuery(
    convexApi.branches.list,
    canQuery && entityType === 'branches' ? { clinicId } : 'skip'
  );

  const treatments = useQuery(
    convexApi.treatments.list,
    canQuery && entityType === 'treatments'
      ? { clinicId, sortBy: 'name' as const, sortOrder: 'asc' as const }
      : 'skip'
  );

  const allergies = useQuery(
    convexApi.allergies.list,
    canQuery && entityType === 'allergies' && clinicId
      ? { clinicId }
      : 'skip'
  );

  const stockPage = useQuery(
    convexApi.stockItems.listPageForActiveClinic,
    canQuery && entityType === 'stock' ? { page: 1, limit: 500 } : 'skip'
  );

  const exportsQuery = useConvexExportJobs(undefined, {
    enabled: Boolean(canQuery && entityType === 'reports')
  });

  const medicinesQuery = useConvexMedicinesList({
    enabled: Boolean(canQuery && entityType === 'medicines'),
    sortBy: 'name',
    sortOrder: 'asc'
  });

  return useMemo(() => {
    const loadingBranches =
      entityType === 'branches' && canQuery && branches === undefined;
    const loadingTreatments =
      entityType === 'treatments' && canQuery && treatments === undefined;
    const loadingAllergies =
      entityType === 'allergies' && canQuery && allergies === undefined;
    const loadingStock =
      entityType === 'stock' && canQuery && stockPage === undefined;
    const loadingReports =
      entityType === 'reports' && exportsQuery.isLoading;
    const loadingMedicines =
      entityType === 'medicines' && medicinesQuery.isFetching;

    switch (entityType) {
      case 'branches':
        return {
          items:
            branches?.map((b) => ({
              id: b.id,
              name: b.name
            })) ?? [],
          isFetching: loadingBranches
        };
      case 'treatments':
        return {
          items:
            treatments?.map((t) => ({
              id: t.id,
              name: t.name
            })) ?? [],
          isFetching: loadingTreatments
        };
      case 'allergies':
        return {
          items:
            allergies?.data.map((a) => ({
              id: a.id,
              name: a.name
            })) ?? [],
          isFetching: loadingAllergies
        };
      case 'stock':
        return {
          items:
            stockPage?.data.map((s: StockItemListItem) => ({
              id: s.id,
              name: s.name
            })) ?? [],
          isFetching: loadingStock
        };
      case 'reports':
        return {
          items:
            exportsQuery.data?.data.map((e) => ({
              id: e.id,
              name: e.fileName ?? `${e.entityType} - ${e.format}`
            })) ?? [],
          isFetching: loadingReports
        };
      case 'medicines':
        return {
          items: medicinesQuery.medicines.map((m) => ({
            id: m.id,
            name: m.name
          })),
          isFetching: loadingMedicines
        };
      default:
        return { items: [], isFetching: false };
    }
  }, [
    entityType,
    canQuery,
    branches,
    treatments,
    allergies,
    stockPage,
    exportsQuery.data,
    exportsQuery.isLoading,
    medicinesQuery.medicines,
    medicinesQuery.isFetching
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
    if (!currentLevel || !entityType) {
      return [];
    }

    const navItem = ENTITY_LIST_NAV_ITEMS.find(
      (n) => n.entityType === entityType
    );
    if (!navItem) {
      return [];
    }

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
      }
    }));
  }, [currentLevel, entityType, rawItems, entityActions, close]);

  return { items, isFetching };
}

const GLOBAL_SEARCH_LIMIT = 5;

type UnifiedNonPatientBuckets = Pick<
  ConvexCommandPaletteUnifiedEntitySearchResult,
  'branches' | 'treatments' | 'allergies' | 'stockItems' | 'medicines' | 'exportJobs'
>;

const UNIFIED_TO_ENTITY: {
  [K in keyof UnifiedNonPatientBuckets]: EntityActionType;
} = {
  branches: 'branches',
  treatments: 'treatments',
  allergies: 'allergies',
  stockItems: 'stock',
  medicines: 'medicines',
  exportJobs: 'reports'
};

export interface GlobalEntitySearchResult {
  groups: CommandPaletteGroup[];
  globalPatientRows: CommandPalettePatientSummary[];
  isFetching: boolean;
}

export function useGlobalEntitySearch(
  query: string,
  enabled: boolean,
  close: () => void
): GlobalEntitySearchResult {
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const clinicId = activeClinic?.id;

  const shouldRun =
    enabled &&
    !convexAuthedQuerySkip &&
    Boolean(clinicId) &&
    query.trim().length > 0;

  const unified = useQuery(
    convexApi.commandPalette.unifiedEntitySearch,
    shouldRun && clinicId
      ? {
          clinicId,
          search: query,
          limitPerGroup: GLOBAL_SEARCH_LIMIT
        }
      : 'skip'
  );

  const branchActions = useEntityActions('branches');
  const treatmentActions = useEntityActions('treatments');
  const allergyActions = useEntityActions('allergies');
  const stockActions = useEntityActions('stock');
  const medicineActions = useEntityActions('medicines');
  const reportActions = useEntityActions('reports');

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    if (!shouldRun || !unified) {
      return [];
    }

    const result: CommandPaletteGroup[] = [];
    const bucketKeys = Object.keys(
      UNIFIED_TO_ENTITY
    ) as (keyof UnifiedNonPatientBuckets)[];

    for (const bucketKey of bucketKeys) {
      const entityType = UNIFIED_TO_ENTITY[bucketKey];
      const items = unified[bucketKey] as { id: string; name: string }[];
      const navItem = ENTITY_LIST_NAV_ITEMS.find(
        (n) => n.entityType === entityType
      );
      if (!navItem) {
        continue;
      }

      if (items.length === 0) {
        continue;
      }

      const paletteItems: CommandPaletteItem[] = items.map((item) => ({
        id: `globalSearch.${entityType}.${item.id}`,
        labelKey: item.name,
        icon: navItem.icon,
        keywords: [item.name],
        onSelect: () => {
          close();
          if (entityType === 'branches') {
            branchActions.click(item);
            return;
          }
          if (entityType === 'treatments') {
            treatmentActions.click(item);
            return;
          }
          if (entityType === 'allergies') {
            allergyActions.click(item);
            return;
          }
          if (entityType === 'stock') {
            stockActions.click(item);
            return;
          }
          if (entityType === 'medicines') {
            medicineActions.click(item);
            return;
          }
          reportActions.click(item);
        }
      }));

      result.push({
        id: `globalSearch.${entityType}`,
        labelKey: navItem.groupLabelKey,
        items: paletteItems
      });
    }

    return result;
  }, [
    shouldRun,
    unified,
    close,
    branchActions,
    treatmentActions,
    allergyActions,
    stockActions,
    medicineActions,
    reportActions
  ]);

  const globalPatientRows = useMemo<CommandPalettePatientSummary[]>(() => {
    if (!shouldRun || !unified) {
      return [];
    }

    return unified.patients.map((p) => ({
      id: p.id,
      fullName: p.fullName,
      customId: p.customId
    }));
  }, [shouldRun, unified]);

  const isFetching = shouldRun && unified === undefined;

  return { groups, globalPatientRows, isFetching };
}
