import { useMemo } from 'react';
import type {
  PermissionRowModel,
  PermissionSection
} from '@/@types/pages/_app/staff-detail/permission-matrix';
import {
  ACTION_ORDER,
  CLINIC_RESOURCE_KEY,
  CLINIC_SECTION_IDS,
  DISPLAY_PERMISSION_RESOURCE_KEYS,
  HIDDEN_PERMISSIONS,
  PERMISSION_SECTION_COLUMN_COUNT,
  STANDARD_ACCESS_SECTION_IDS,
  STAFF_PERMISSION_ACTION_SECTION,
  STAFF_PERMISSION_SECTION_ORDER,
  STAFF_PERMISSION_SECTION_TITLE_ACTION
} from '@/constants/pages/_app/staff-detail';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';
import type {
  StaffPermissionGroup,
  StaffPermissionItem
} from '@/lib/convex/data/staff';

interface UsePermissionMatrixOptions {
  staffDetail: UseStaffDetailHook;
}

function getOrderedActionsForGroup(group: StaffPermissionGroup): string[] {
  const actionsSet = new Set<string>();

  for (const permission of group.permissions) {
    if (!HIDDEN_PERMISSIONS.includes(permission.name)) {
      actionsSet.add(permission.action);
    }
  }

  const knownActions = ACTION_ORDER.filter((action) => actionsSet.has(action));
  const unknownActions = [...actionsSet]
    .filter((action) => !(ACTION_ORDER as readonly string[]).includes(action))
    .sort((left, right) => left.localeCompare(right));

  return [...knownActions, ...unknownActions];
}

function getPermissionsForAction(
  group: StaffPermissionGroup,
  action: string
): StaffPermissionItem[] {
  return group.permissions.filter(
    (item) => item.action === action && !HIDDEN_PERMISSIONS.includes(item.name)
  );
}

function createEmptySection(): PermissionSection {
  return {
    id: null,
    titleAction: null,
    actions: []
  };
}

function createEmptySectionWithTitle(sectionId: string): PermissionSection {
  return {
    id: sectionId,
    titleAction: STAFF_PERMISSION_SECTION_TITLE_ACTION[sectionId] ?? sectionId,
    actions: []
  };
}

function isStandardAccessSectionMap(
  sectionMap: Map<string, PermissionSection>
) {
  if (!sectionMap.has('view')) {
    return false;
  }

  return [...sectionMap.keys()].every((sectionId) =>
    (STANDARD_ACCESS_SECTION_IDS as readonly string[]).includes(sectionId)
  );
}

function isClinicSectionMap(sectionMap: Map<string, PermissionSection>) {
  if (!sectionMap.has('view')) {
    return false;
  }

  return [...sectionMap.keys()].every((sectionId) =>
    (CLINIC_SECTION_IDS as readonly string[]).includes(sectionId)
  );
}

function buildStandardAccessSections(
  sectionMap: Map<string, PermissionSection>
): PermissionSection[] {
  return [
    sectionMap.get('view') ?? createEmptySectionWithTitle('view'),
    sectionMap.get('create') ?? createEmptySectionWithTitle('create'),
    sectionMap.get('edit') ?? createEmptySectionWithTitle('edit')
  ];
}

function buildClinicSections(
  sectionMap: Map<string, PermissionSection>
): PermissionSection[] {
  return CLINIC_SECTION_IDS.map(
    (sectionId) =>
      sectionMap.get(sectionId) ?? createEmptySectionWithTitle(sectionId)
  );
}

function mergePermissionSections(
  sectionId: string,
  titleAction: string,
  sections: PermissionSection[]
): PermissionSection {
  return {
    id: sectionId,
    titleAction,
    actions: sections.flatMap((section) => section.actions)
  };
}

function getSectionById(sections: PermissionSection[], sectionId: string) {
  return sections.find((section) => section.id === sectionId) ?? null;
}

function fillPermissionSections(sections: PermissionSection[]) {
  const filledSections = sections.slice(0, PERMISSION_SECTION_COLUMN_COUNT);

  while (filledSections.length < PERMISSION_SECTION_COLUMN_COUNT) {
    filledSections.push(createEmptySection());
  }

  return filledSections;
}

function buildSectionsWithViewAll(
  orderedSections: PermissionSection[],
  viewAllSection: PermissionSection
): PermissionSection[] {
  const viewSection = getSectionById(orderedSections, 'view');
  const createSection = getSectionById(orderedSections, 'create');
  const editSection = getSectionById(orderedSections, 'edit');
  const middleSections = orderedSections.filter(
    (section) => section.id !== 'view' && section.id !== 'view_all'
  );
  const middleSection =
    createSection && editSection
      ? mergePermissionSections('create_edit', 'createEdit', middleSections)
      : middleSections.length > 1
        ? mergePermissionSections(
            middleSections[0].id ?? 'edit',
            middleSections[0].titleAction ?? 'update',
            middleSections
          )
        : (middleSections[0] ?? createEmptySection());

  return fillPermissionSections([
    viewSection ?? createEmptySection(),
    middleSection,
    viewAllSection
  ]);
}

function buildSectionsWithoutViewAll(
  orderedSections: PermissionSection[]
): PermissionSection[] {
  const viewSection = getSectionById(orderedSections, 'view');
  const createSection = getSectionById(orderedSections, 'create');
  const editSections = orderedSections.filter(
    (section) => section.id !== 'view' && section.id !== 'create'
  );
  const editSection =
    editSections.length > 1
      ? mergePermissionSections('edit', 'update', editSections)
      : (editSections[0] ?? createEmptySection());

  return fillPermissionSections([
    viewSection ?? createEmptySection(),
    createSection ?? createEmptySection(),
    editSection
  ]);
}

function buildSectionsForGroup(
  group: StaffPermissionGroup
): PermissionSection[] {
  const sectionMap = new Map<string, PermissionSection>();

  for (const action of getOrderedActionsForGroup(group)) {
    const sectionId =
      (STAFF_PERMISSION_ACTION_SECTION as Record<string, string>)[action] ??
      action;
    const titleAction =
      (STAFF_PERMISSION_SECTION_TITLE_ACTION as Record<string, string>)[
        sectionId
      ] ?? action;
    const section =
      sectionMap.get(sectionId) ??
      ({
        id: sectionId,
        titleAction,
        actions: []
      } satisfies PermissionSection);

    section.actions.push(action);
    sectionMap.set(sectionId, section);
  }

  if (isStandardAccessSectionMap(sectionMap)) {
    return buildStandardAccessSections(sectionMap);
  }
  if (
    group.resource === CLINIC_RESOURCE_KEY &&
    isClinicSectionMap(sectionMap)
  ) {
    return buildClinicSections(sectionMap);
  }

  const orderedSections = [
    ...STAFF_PERMISSION_SECTION_ORDER.flatMap((sectionId) => {
      const section = sectionMap.get(sectionId);
      if (!section) return [];
      sectionMap.delete(sectionId);

      return [section];
    }),
    ...[...sectionMap.values()].sort((left, right) =>
      String(left.id).localeCompare(String(right.id))
    )
  ];
  const viewAllIndex = orderedSections.findIndex(
    (section) => section.id === 'view_all'
  );
  const viewAllSection =
    viewAllIndex === -1 ? null : orderedSections.splice(viewAllIndex, 1)[0];

  if (viewAllSection) {
    return buildSectionsWithViewAll(orderedSections, viewAllSection);
  }

  return buildSectionsWithoutViewAll(orderedSections);
}

function getSectionSignature(sections: PermissionSection[]) {
  return sections.map((section) => section.titleAction ?? '').join('|');
}

function isStandardAccessGroup(sections: PermissionSection[]) {
  return (
    sections[0]?.id === 'view' &&
    sections[1]?.id === 'create' &&
    sections[2]?.id === 'edit'
  );
}

function hasViewAllGroup(sections: PermissionSection[]) {
  return sections.some((section) => section.id === 'view_all');
}

export type UsePermissionMatrixHook = ReturnType<typeof usePermissionMatrix>;

export function usePermissionMatrix(options: UsePermissionMatrixOptions) {
  const staffDetail = options.staffDetail;

  const groupByResource = useMemo(() => {
    const map = new Map<string, StaffPermissionGroup>();

    for (const group of staffDetail.permissionGroups) {
      map.set(group.resource, group);
    }

    return map;
  }, [staffDetail.permissionGroups]);

  const rowModels = useMemo<PermissionRowModel[]>(() => {
    return DISPLAY_PERMISSION_RESOURCE_KEYS.map((key) =>
      groupByResource.get(key)
    )
      .filter((group): group is StaffPermissionGroup => group !== undefined)
      .map((group, sourceIndex) => {
        const sections = buildSectionsForGroup(group);

        return {
          group,
          sections,
          signature: getSectionSignature(sections),
          isStandardAccessGroup: isStandardAccessGroup(sections),
          hasViewAllGroup: hasViewAllGroup(sections),
          sourceIndex
        };
      })
      .sort((left, right) => {
        if (left.isStandardAccessGroup !== right.isStandardAccessGroup) {
          return left.isStandardAccessGroup ? -1 : 1;
        }

        if (left.hasViewAllGroup !== right.hasViewAllGroup) {
          return left.hasViewAllGroup ? -1 : 1;
        }

        return left.sourceIndex - right.sourceIndex;
      });
  }, [groupByResource]);

  return {
    rowModels,
    disabled: staffDetail.isPermissionsReadOnly,
    enabledPermissions: staffDetail.enabledPermissions,
    onTogglePermission: staffDetail.handleTogglePermission,
    getBackendPermissionNames: staffDetail.getBackendPermissionNames,
    getPermissionsForAction
  };
}
