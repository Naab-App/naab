import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/utils/common';
import type { PermissionGroup as PermissionGroupType } from '@/api/permissions';

interface PermissionGroupProps {
  group: PermissionGroupType;
  enabledPermissions: Set<string>;
  onTogglePermission: (permissionId: string, permissionName: string) => void;
  disabled: boolean;
}

const ACTION_ORDER = ['read', 'create', 'update', 'delete', 'issue', 'cancel', 'manage'];

export function PermissionGroup(props: PermissionGroupProps) {
  const { t } = useTranslation();

  const sortedPermissions = [...props.group.permissions].sort((a, b) => {
    const aIndex = ACTION_ORDER.indexOf(a.action);
    const bIndex = ACTION_ORDER.indexOf(b.action);
    return aIndex - bIndex;
  });

  return (
    <div className="border border-border-default rounded-lg overflow-hidden">
      <div className="bg-background-surface px-4 py-3 border-b border-border-default">
        <h3 className="font-medium text-text-primary">
          {t(`staffPermissions.resources.${props.group.resource}`)}
        </h3>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-6">
          {sortedPermissions.map((permission) => {
            const isEnabled = props.enabledPermissions.has(permission.name);
            return (
              <label
                key={permission.id}
                className={cn(
                  'flex items-center gap-2 cursor-pointer select-none',
                  props.disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                <Checkbox
                  checked={isEnabled}
                  onCheckedChange={() =>
                    props.onTogglePermission(permission.id, permission.name)
                  }
                  disabled={props.disabled}
                />
                <span className="text-sm">
                  <span
                    className={cn(
                      'font-medium',
                      isEnabled ? 'text-text-primary' : 'text-text-tertiary'
                    )}
                  >
                    {t(`staffPermissions.actions.${permission.action}`)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
