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
  const empty = useCalendarContext().renderers?.doctorViewEmptyState;
  const description = empty
    ? empty.description
    : t('bigCalendar.noDoctorsDescription');

  return (
    <div className="flex h-full items-center justify-center">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UsersIcon className="size-5" />
          </EmptyMedia>
          <EmptyTitle>{empty?.title ?? t('bigCalendar.noDoctors')}</EmptyTitle>
          {description && (
            <EmptyDescription>{description}</EmptyDescription>
          )}
        </EmptyHeader>
      </Empty>
    </div>
  );
}
