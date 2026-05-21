import { Fragment, useMemo } from 'react';
import type {
  StaffPermissionGroup,
  StaffPermissionItem
} from '@/lib/convex/data/staff';
import { CheckIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  ACTION_ORDER,
  CLINIC_RESOURCE_KEY,
  DISPLAY_PERMISSION_RESOURCE_KEYS,
  HIDDEN_PERMISSIONS,
  PERMISSION_SECTION_COLUMN_COUNT,
  STAFF_PERMISSION_ACTION_SECTION,
  STAFF_PERMISSION_SECTION_ORDER,
  STAFF_PERMISSION_SECTION_TITLE_ACTION
} from '@/components/pages/_app/staff-detail/permission-constants';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';
import { cn } from '@/utils/common/cn';

interface PermissionListProps {
  staffDetail: UseStaffDetailHook;
}

interface PermissionSection {
  id: string | null;
  titleAction: string | null;
  actions: string[];
}

interface PermissionRowModel {
  group: StaffPermissionGroup;
  sections: PermissionSection[];
  signature: string;
  isStandardAccessGroup: boolean;
  hasViewAllGroup: boolean;
  sourceIndex: number;
}

const permissionMatrixGridClass =
  'grid min-w-[560px] grid-cols-[minmax(12rem,1.05fr)_repeat(3,minmax(7rem,1fr))]';
const STANDARD_ACCESS_SECTION_IDS = ['view', 'create', 'edit'] as const;
const CLINIC_SECTION_IDS = [
  'view',
  'dentist_information',
  'financials'
] as const;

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

interface PermissionSectionHeaderRowProps {
  sections: PermissionSection[];
}

function PermissionSectionHeaderRow(props: PermissionSectionHeaderRowProps) {
  const { t } = useTranslation();

  return (
    <div
      role="row"
      className={cn(
        permissionMatrixGridClass,
        'border-border-default border-b bg-background-table-header'
      )}
    >
      <div
        role="columnheader"
        aria-label={t('staffPermissions.table.permissionColumn')}
        className="sticky start-0 z-10 min-h-12 border-border-default bg-background-table-header border-e px-4 py-3"
      />
      {props.sections.map((section, index) => (
        <div
          key={`${section.titleAction ?? 'empty'}-${index}`}
          role="columnheader"
          className={cn(
            'flex min-h-12 items-center justify-center px-3 py-3 text-center md:px-4',
            index < PERMISSION_SECTION_COLUMN_COUNT - 1 &&
              'border-border-default border-e'
          )}
        >
          {section.titleAction ? (
            <span className="text-sm font-semibold leading-snug text-text-primary">
              {t(`staffPermissions.actions.${section.titleAction}`)}
            </span>
          ) : (
            <span className="sr-only">Empty section</span>
          )}
        </div>
      ))}
    </div>
  );
}

interface PermissionActionToggleProps {
  group: StaffPermissionGroup;
  action: string;
  enabledPermissions: Set<string>;
  disabled: boolean;
  onTogglePermission: UseStaffDetailHook['handleTogglePermission'];
  getBackendPermissionNames: UseStaffDetailHook['getBackendPermissionNames'];
}

function PermissionActionToggle(props: PermissionActionToggleProps) {
  const actionPermissions = getPermissionsForAction(props.group, props.action);
  const permission = actionPermissions[0] ?? null;
  const backendPermissionNames = [
    ...new Set(
      actionPermissions.flatMap((item) => [
        ...props.getBackendPermissionNames(item.name)
      ])
    )
  ];
  const isEnabled =
    backendPermissionNames.length > 0 &&
    backendPermissionNames.every((permissionName) =>
      props.enabledPermissions.has(permissionName)
    );
  const isInteractive = permission !== null && !props.disabled;
  const StateIcon = isEnabled ? CheckIcon : XIcon;

  const handleToggle = () => {
    if (!isInteractive) return;
    props.onTogglePermission(permission.id, permission.name);
  };

  return (
    <div
      tabIndex={isInteractive ? 0 : -1}
      className={cn(
        'flex min-h-14 flex-1 w-full items-center justify-center transition-colors',
        permission !== null && isEnabled && 'bg-primary/5 text-primary',
        permission !== null &&
          !isEnabled &&
          'bg-destructive/4 text-destructive',
        isInteractive &&
          (isEnabled
            ? 'cursor-pointer hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:outline-none'
            : 'cursor-pointer hover:bg-destructive/7 focus-visible:bg-destructive/7 focus-visible:outline-none'),
        !isInteractive && 'cursor-not-allowed opacity-60'
      )}
      onClick={handleToggle}
      onKeyDown={(event) => {
        if (event.key !== ' ') return;
        event.preventDefault();
        handleToggle();
      }}
    >
      {permission !== null ? (
        <StateIcon
          className="pointer-events-none size-8 opacity-65"
          weight="bold"
        />
      ) : (
        <span className="text-sm text-text-tertiary">-</span>
      )}
    </div>
  );
}

interface PermissionSectionCellProps {
  group: StaffPermissionGroup;
  section: PermissionSection;
  enabledPermissions: Set<string>;
  disabled: boolean;
  onTogglePermission: UseStaffDetailHook['handleTogglePermission'];
  getBackendPermissionNames: UseStaffDetailHook['getBackendPermissionNames'];
}

function PermissionSectionCell(props: PermissionSectionCellProps) {
  if (props.section.actions.length === 0) {
    return (
      <div className="flex h-full min-h-14 w-full items-center justify-center">
        <span className="text-sm text-text-tertiary">-</span>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-14 w-full flex-col">
      {props.section.actions.map((action) => (
        <PermissionActionToggle
          key={action}
          group={props.group}
          action={action}
          enabledPermissions={props.enabledPermissions}
          disabled={props.disabled}
          onTogglePermission={props.onTogglePermission}
          getBackendPermissionNames={props.getBackendPermissionNames}
        />
      ))}
    </div>
  );
}

export function PermissionList(props: PermissionListProps) {
  const { t } = useTranslation();

  const groupByResource = useMemo(() => {
    const map = new Map<string, StaffPermissionGroup>();

    for (const group of props.staffDetail.permissionGroups) {
      map.set(group.resource, group);
    }

    return map;
  }, [props.staffDetail.permissionGroups]);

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

  const disabled =
    props.staffDetail.selectedMember?.role === 'owner' ||
    !props.staffDetail.canEditPermissions;
  const enabledPermissions = props.staffDetail.enabledPermissions;
  const onTogglePermission = props.staffDetail.handleTogglePermission;
  const getBackendPermissionNames = props.staffDetail.getBackendPermissionNames;

  if (rowModels.length === 0) {
    return null;
  }

  return (
    <div
      role="table"
      aria-label={t('staffPermissions.title')}
      className="w-full overflow-x-auto border-border-default border-b"
    >
      {rowModels.map((row, rowIndex) => {
        const previousRow = rowModels[rowIndex - 1];
        const shouldRenderHeader =
          !previousRow || previousRow.signature !== row.signature;
        const isLastRow = rowIndex === rowModels.length - 1;

        return (
          <Fragment key={row.group.resource}>
            {shouldRenderHeader ? (
              <PermissionSectionHeaderRow sections={row.sections} />
            ) : null}
            <div
              role="row"
              className={cn(
                permissionMatrixGridClass,
                'items-stretch gap-0 bg-background-base',
                !isLastRow && 'border-border-default border-b'
              )}
            >
              <div
                role="rowheader"
                className="sticky start-0 z-10 flex min-h-16 items-center border-border-default bg-background-base border-e px-4 py-4 text-start"
              >
                <TruncateText className="min-w-0 text-sm font-medium text-text-primary">
                  {t(`staffPermissions.resources.${row.group.resource}`)}
                </TruncateText>
              </div>
              {row.sections.map((section, sectionIndex) => (
                <div
                  key={`${section.id ?? 'empty'}-${sectionIndex}`}
                  role="cell"
                  className={cn(
                    'flex min-w-0 w-full items-stretch',
                    sectionIndex < PERMISSION_SECTION_COLUMN_COUNT - 1 &&
                      'border-border-default border-e'
                  )}
                >
                  <PermissionSectionCell
                    group={row.group}
                    section={section}
                    enabledPermissions={enabledPermissions}
                    disabled={disabled}
                    onTogglePermission={onTogglePermission}
                    getBackendPermissionNames={getBackendPermissionNames}
                  />
                </div>
              ))}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
