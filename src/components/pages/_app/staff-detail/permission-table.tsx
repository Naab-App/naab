import type {
  StaffPermissionGroup,
  StaffPermissionItem
} from '@/lib/convex/data/staff';
import { useTranslation } from 'react-i18next';
import {
  ACTION_ORDER,
  HIDDEN_PERMISSIONS,
  type PermissionCategory
} from '@/components/pages/_app/staff-detail/permission-constants';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';
import { cn } from '@/utils/common/cn';

interface PermissionTableProps {
  category: PermissionCategory;
  staffDetail: UseStaffDetailHook;
}

function getActionsForCategory(groups: StaffPermissionGroup[]): string[] {
  const actionsSet = new Set<string>();

  for (const group of groups) {
    for (const permission of group.permissions) {
      if (!HIDDEN_PERMISSIONS.includes(permission.name)) {
        actionsSet.add(permission.action);
      }
    }
  }

  return ACTION_ORDER.filter((action) => actionsSet.has(action));
}

function getPermissionForCell(
  group: StaffPermissionGroup,
  action: string
): StaffPermissionItem | null {
  const permission = group.permissions.find(
    (p) => p.action === action && !HIDDEN_PERMISSIONS.includes(p.name)
  );

  return permission ?? null;
}

export function PermissionTable(props: PermissionTableProps) {
  const { t } = useTranslation();
  const { category, staffDetail } = props;
  const groups = staffDetail.permissionGroups;
  const enabledPermissions = staffDetail.enabledPermissions;
  const onTogglePermission = staffDetail.handleTogglePermission;
  const disabled = staffDetail.selectedMember?.role === 'owner';

  const categoryGroups = groups.filter((g) =>
    category.resources.includes(g.resource)
  );

  if (categoryGroups.length === 0) {
    return null;
  }

  const sortedGroups = [...categoryGroups].sort((a, b) => {
    const aIndex = category.resources.indexOf(a.resource);
    const bIndex = category.resources.indexOf(b.resource);

    return aIndex - bIndex;
  });

  const actions = getActionsForCategory(categoryGroups);

  return (
    <div className="rounded-lg border border-border-default overflow-hidden">
      <Table containerClassName="rounded-none overflow-visible">
        <TableHeader>
          <TableRow className="bg-accent-primary/10 hover:bg-accent-primary/10 border-b border-border-default">
            <TableHead className="text-start font-semibold text-text-primary py-3 px-4 w-[220px] min-w-[220px]">
              {t(category.labelKey)}
            </TableHead>
            {actions.map((action) => (
              <TableHead
                key={action}
                className="text-center font-medium text-text-primary py-3 px-4"
              >
                {t(`staffPermissions.actions.${action}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedGroups.map((group, index) => (
            <TableRow
              key={group.resource}
              className={cn(
                'border-b border-border-default/60 hover:bg-background-surface/40',
                index === sortedGroups.length - 1 && 'border-b-0'
              )}
            >
              <TableCell className="font-medium text-text-primary px-4 w-[220px] min-w-[220px]">
                {t(`staffPermissions.resources.${group.resource}`)}
              </TableCell>
              {actions.map((action) => {
                const permission = getPermissionForCell(group, action);
                const isEnabled = permission
                  ? enabledPermissions.has(permission.name)
                  : false;

                return (
                  <TableCell key={action} className="text-center py-3 px-0">
                    {permission ? (
                      <div className="flex justify-center">
                        <Checkbox
                          checked={isEnabled}
                          onCheckedChange={() =>
                            onTogglePermission(permission.id, permission.name)
                          }
                          disabled={disabled}
                          className={cn(
                            disabled && 'opacity-50 cursor-not-allowed'
                          )}
                        />
                      </div>
                    ) : (
                      <span className="text-text-quaternary">-</span>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
