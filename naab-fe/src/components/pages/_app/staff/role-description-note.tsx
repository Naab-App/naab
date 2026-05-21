import { InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';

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
      <TruncateText
        as="p"
        className="min-w-0 flex-1 text-sm text-primary leading-relaxed"
      >
        {description}
      </TruncateText>
    </div>
  );
}
