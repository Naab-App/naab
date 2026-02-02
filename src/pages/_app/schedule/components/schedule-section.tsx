import { useState } from 'react';

import { CalendarBlankIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { GroupedAppointment } from '@/hooks/pages/_app/schedule';
import { TimelineDateGroup } from '@/pages/_app/schedule/components/timeline-date-group';

interface ScheduleSectionProps {
  title: string;
  count: number;
  appointments: GroupedAppointment[];
  defaultExpanded?: boolean;
}

export function ScheduleSection(props: ScheduleSectionProps) {
  const { t } = useTranslation();
  const [openItems, setOpenItems] = useState<string[]>(
    props.defaultExpanded ? ['section'] : []
  );

  return (
    <div className="rounded-lg border border-border-default bg-background-base overflow-hidden">
      <Accordion value={openItems} onValueChange={setOpenItems}>
        <AccordionItem value="section" className="border-0">
          <AccordionTrigger className="px-3 py-4 hover:bg-background-surface/50">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-text-primary">
                {props.title}
              </span>
              <Badge
                variant="outline"
                className="rounded-full px-2 py-0 text-[11px] border-border-default bg-background-surface/60 text-text-secondary"
              >
                {props.count}
              </Badge>
            </div>
          </AccordionTrigger>
          <AccordionPanel className="px-3 pb-5 pt-1">
            {props.appointments.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarBlankIcon weight="duotone" className="size-5" />
                  </EmptyMedia>
                  <EmptyTitle>{t('schedulePage.noAppointments')}</EmptyTitle>
                  <EmptyDescription>
                    {t('schedulePage.noAppointmentsDescription')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="pt-2">
                {props.appointments.map((group, index) => (
                  <TimelineDateGroup
                    key={group.date.toISOString()}
                    date={group.date}
                    appointments={group.appointments}
                    isLast={index === props.appointments.length - 1}
                  />
                ))}
              </div>
            )}
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
