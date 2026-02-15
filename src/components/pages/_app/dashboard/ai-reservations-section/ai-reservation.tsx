import {
  CheckIcon,
  ClockIcon,
  WhatsappLogoIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { Card, CardContent } from '@/components/ui/card';

export function AIReservation() {
  const { t } = useTranslation();

  return (
    <Card className="group px-4 cursor-pointer bg-background-base pe-2">
      <CardContent className="flex gap-x-3 items-center">
        <div className="relative flex justify-center items-center h-11 bg-secondary size-12 rounded-3xl overflow-hidden">
          <WhatsappLogoIcon className="text-secondary-foreground size-6" />
        </div>
        <div className="flex flex-col ms-1">
          <p className="text-text-primary text-base">
            {t('dashboard.aiReservations.sample.name')}
          </p>
          <p className="flex gap-x-0.5 items-center text-text-tertiary text-sm">
            <span>
              <ClockIcon />
            </span>
            {t('dashboard.aiReservations.sample.time')}
          </p>
        </div>
        <div className="ms-auto flex items-center gap-x-1">
          <IconButton
            size="equal"
            variant="ghost"
            className="p-1"
            icon={<XIcon className="size-5 text-text-tertiary" />}
            tooltip={t('dashboard.aiReservations.reject')}
          />
          <IconButton
            size="equal"
            variant="ghost"
            className="p-1"
            icon={<CheckIcon className="size-5 text-text-tertiary" />}
            tooltip={t('dashboard.aiReservations.accept')}
          />
        </div>
      </CardContent>
    </Card>
  );
}
