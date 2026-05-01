import { InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

interface RoleDescriptionNoteProps {
  role: string | readonly string[] | undefined;
}

export function RoleDescriptionNote(props: RoleDescriptionNoteProps) {
  const { t } = useTranslation();
  if (typeof props.role !== 'string' || !props.role) return null;
  const description = t(
    `staff.inviteMemberDialog.roleDescriptions.${props.role}`,
    ''
  );

  if (!description) return null;

  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-primary/10 px-3.5 py-3 text-start">
      <InfoIcon
        className="size-4.5 shrink-0 text-primary mt-0.5"
        weight="fill"
      />
      <p className="text-sm text-primary leading-relaxed">{description}</p>
    </div>
  );
}
