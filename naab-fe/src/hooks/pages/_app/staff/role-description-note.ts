import { useTranslation } from 'react-i18next';

interface RoleDescriptionNoteProps {
  role: string | readonly string[] | undefined;
}

export type RoleDescriptionNoteHook = ReturnType<typeof useRoleDescriptionNote>;

export function useRoleDescriptionNote(props: RoleDescriptionNoteProps) {
  const { t } = useTranslation();
  const role =
    typeof props.role === 'string' && props.role.length > 0 ? props.role : null;

  if (!role) {
    return { description: null };
  }

  const description = t(`staff.inviteMemberDialog.roleDescriptions.${role}`, '');

  return {
    description: description.length > 0 ? description : null
  };
}
