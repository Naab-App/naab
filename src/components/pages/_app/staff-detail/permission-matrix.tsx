import type { PermissionGroup } from '@/api/permissions/types';

import { PERMISSION_CATEGORIES } from './permission-constants';
import { PermissionTable } from './permission-table';

interface PermissionMatrixProps {
  groups: PermissionGroup[];
  enabledPermissions: Set<string>;
  onTogglePermission: (permissionId: string, permissionName: string) => void;
  disabled: boolean;
}

export function PermissionMatrix(props: PermissionMatrixProps) {
  const { groups, enabledPermissions, onTogglePermission, disabled } = props;

  return (
    <div className="flex flex-col gap-6">
      {PERMISSION_CATEGORIES.map((category) => (
        <PermissionTable
          key={category.key}
          category={category}
          groups={groups}
          enabledPermissions={enabledPermissions}
          onTogglePermission={onTogglePermission}
          disabled={disabled}
        />
      ))}
    </div>
  );
}
