import { UserIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';

interface ProfileCardProps {
  createClinic: CreateClinicHook;
}

export function ProfileCard(props: ProfileCardProps) {
  return (
    <div className="flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 w-full transition-colors duration-150 text-start">
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <UserIcon className="size-6 text-text-secondary" weight="duotone" />
        </div>
        <div className="flex min-w-0 flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-medium">
            {props.createClinic.profile.name}
          </p>
          <TruncateText
            as="p"
            className="text-text-secondary text-xs"
          >
            {props.createClinic.profile.email}
          </TruncateText>
        </div>
      </div>
    </div>
  );
}
