import { InfoIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { useRoleDescriptionNote } from '@/hooks/pages/_app/staff/role-description-note';

interface RoleDescriptionNoteProps {
  role: string | readonly string[] | undefined;
}

export function RoleDescriptionNote(props: RoleDescriptionNoteProps) {
  const roleDescriptionNote = useRoleDescriptionNote(props);

  if (!roleDescriptionNote.description) {
    return null;
  }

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
        {roleDescriptionNote.description}
      </TruncateText>
    </div>
  );
}
