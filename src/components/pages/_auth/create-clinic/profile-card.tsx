import { UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { CreateClinicHook } from '@/hooks/pages/_auth/create-clinic';

interface ProfileCardProps {
  createClinic: CreateClinicHook;
}

export function ProfileCard(props: ProfileCardProps) {
  const { t } = useTranslation();
  const clinicsLabel =
    props.createClinic.clinicsCount > 0
      ? t('createClinic.profileCard.clinicsCount', {
          count: props.createClinic.clinicsCount
        })
      : t('createClinic.profileCard.noClinics');

  return (
    <div className="flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 w-full transition-colors duration-150 text-start">
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <UserIcon className="size-6 text-text-secondary" weight="duotone" />
        </div>
        <div className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-medium">
            {props.createClinic.profile.name}
          </p>
          <p className="text-text-secondary text-xs">{clinicsLabel}</p>
        </div>
      </div>
    </div>
  );
}
