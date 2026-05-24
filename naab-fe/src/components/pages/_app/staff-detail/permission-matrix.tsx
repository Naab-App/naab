import { Fragment } from 'react';
import type { PermissionSection } from '@/@types/pages/_app/staff-detail/permission-matrix';
import { CheckIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  PERMISSION_MATRIX_GRID_CLASS,
  PERMISSION_SECTION_COLUMN_COUNT
} from '@/constants/pages/_app/staff-detail';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';
import { usePermissionMatrix } from '@/hooks/pages/_app/staff-detail/permission-matrix';
import type { StaffPermissionGroup } from '@/lib/convex/data/staff';
import { cn } from '@/utils/common/cn';

interface PermissionMatrixProps {
  staffDetail: UseStaffDetailHook;
}

interface PermissionSectionHeaderRowProps {
  sections: PermissionSection[];
}

function PermissionSectionHeaderRow(props: PermissionSectionHeaderRowProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        PERMISSION_MATRIX_GRID_CLASS,
        'border-border-default border-b bg-background-table-header'
      )}
    >
      <div className="sticky start-0 z-10 min-h-12 border-border-default bg-background-table-header border-e px-4 py-3" />
      {props.sections.map((section, index) => (
        <div
          key={`${section.titleAction ?? 'empty'}-${index}`}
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
          ) : null}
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
  getPermissionsForAction: ReturnType<
    typeof usePermissionMatrix
  >['getPermissionsForAction'];
}

function PermissionActionToggle(props: PermissionActionToggleProps) {
  const actionPermissions = props.getPermissionsForAction(
    props.group,
    props.action
  );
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
  getPermissionsForAction: ReturnType<
    typeof usePermissionMatrix
  >['getPermissionsForAction'];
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
          getPermissionsForAction={props.getPermissionsForAction}
        />
      ))}
    </div>
  );
}

export function PermissionMatrix(props: PermissionMatrixProps) {
  const { t } = useTranslation();
  const permissionMatrix = usePermissionMatrix({
    staffDetail: props.staffDetail
  });

  if (permissionMatrix.rowModels.length === 0) {
    return null;
  }

  return (
    <div
      data-permission-matrix
      className="w-full overflow-x-auto border-border-default border-b"
    >
      {permissionMatrix.rowModels.map((row, rowIndex) => {
        const previousRow = permissionMatrix.rowModels[rowIndex - 1];
        const shouldRenderHeader =
          !previousRow || previousRow.signature !== row.signature;
        const isLastRow = rowIndex === permissionMatrix.rowModels.length - 1;

        return (
          <Fragment key={row.group.resource}>
            {shouldRenderHeader ? (
              <PermissionSectionHeaderRow sections={row.sections} />
            ) : null}
            <div
              className={cn(
                PERMISSION_MATRIX_GRID_CLASS,
                'items-stretch gap-0 bg-background-base',
                !isLastRow && 'border-border-default border-b'
              )}
            >
              <div className="sticky start-0 z-10 flex min-h-16 items-center border-border-default bg-background-base border-e px-4 py-4 text-start">
                <TruncateText className="min-w-0 text-sm font-medium text-text-primary">
                  {t(`staffPermissions.resources.${row.group.resource}`)}
                </TruncateText>
              </div>
              {row.sections.map((section, sectionIndex) => (
                <div
                  key={`${section.id ?? 'empty'}-${sectionIndex}`}
                  className={cn(
                    'flex min-w-0 w-full items-stretch',
                    sectionIndex < PERMISSION_SECTION_COLUMN_COUNT - 1 &&
                      'border-border-default border-e'
                  )}
                >
                  <PermissionSectionCell
                    group={row.group}
                    section={section}
                    enabledPermissions={permissionMatrix.enabledPermissions}
                    disabled={permissionMatrix.disabled}
                    onTogglePermission={permissionMatrix.onTogglePermission}
                    getBackendPermissionNames={
                      permissionMatrix.getBackendPermissionNames
                    }
                    getPermissionsForAction={
                      permissionMatrix.getPermissionsForAction
                    }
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
