import { UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';

export function DoctorViewEmptyState() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();

  const emptyOverride = calendar.renderers?.doctorViewEmptyState;
  const emptyTitle = emptyOverride?.title ?? t('bigCalendar.noDoctors');
  const emptyDescription =
    emptyOverride !== undefined
      ? emptyOverride.description
      : t('bigCalendar.noDoctorsDescription');

  return (
    <div className="flex h-full items-center justify-center">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UsersIcon className="size-5" />
          </EmptyMedia>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          {emptyDescription && (
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          )}
        </EmptyHeader>
      </Empty>
    </div>
  );
}
