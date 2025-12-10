import { StethoscopeIcon } from '@phosphor-icons/react';

import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';

interface ProfileCardProps {
  createClinic: CreateClinicHook;
}

export function ProfileCard(props: ProfileCardProps) {
  return (
    <div className="flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 min-w-90 transition-colors duration-150 text-start">
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <StethoscopeIcon className="size-6 text-text-secondary" weight="regular" />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium">
            {props.createClinic.profile.name}
          </p>
          <p className="text-text-secondary text-xs">
            {props.createClinic.profile.title}
          </p>
        </div>
      </div>
    </div>
  );
}
