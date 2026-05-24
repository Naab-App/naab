import { CalendarXIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';

export function RangeViewCompactNotice() {
  const { t } = useTranslation();

  return (
    <Empty className="border-b py-4 sm:hidden md:p-4">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarXIcon className="size-5" />
        </EmptyMedia>
        <EmptyTitle>{t('bigCalendar.weekViewNotAvailable')}</EmptyTitle>
        <p className="text-muted-foreground text-sm/relaxed">
          {t('bigCalendar.switchToOtherView')}
        </p>
      </EmptyHeader>
    </Empty>
  );
}
