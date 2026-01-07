import { CalendarHeader } from './calendar-header';
import { CurrentTimeIndicator } from './current-time-indicator';
import { DoctorColumn } from './doctor-column';
import { DoctorHeaderRow } from './doctor-header-row';
import { TimeColumn } from './time-column';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  useDoctorScheduleCalendar,
  useDoctorScheduleCalendarLayout
} from '@/hooks/pages/_app/reservations';
import { cn } from '@/utils/common';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export function DoctorScheduleCalendar() {
  const { t } = useTranslation();
  const doctorSchedule = useDoctorScheduleCalendar();
  const { containerRef, scrollAreaRef, columnWidth } = useDoctorScheduleCalendarLayout({
    doctorCount: doctorSchedule.doctors.length,
    isToday: doctorSchedule.isSelectedDateToday
  });

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden bg-background-base',
        doctorSchedule.isFullScreen && 'fixed inset-0 z-50 bg-background'
      )}
    >
      <CalendarHeader
        props={{
          appointmentsCount: doctorSchedule.appointments.length,
          selectedDate: doctorSchedule.selectedDate,
          isToday: doctorSchedule.isSelectedDateToday,
          onGoToToday: doctorSchedule.goToToday,
          onGoToPrevious: doctorSchedule.goToPrevious,
          onGoToNext: doctorSchedule.goToNext,
          isFullScreen: doctorSchedule.isFullScreen,
          onFullScreenToggle: doctorSchedule.toggleFullScreen
        }}
      />
      <div className="flex-1 min-h-0 overflow-hidden" ref={containerRef}>
        <ScrollArea className="h-full" ref={scrollAreaRef}>
          <div className="flex flex-col">
            <div className="flex sticky top-0 z-20 border-b bg-background">
              <div className="w-16 shrink-0 h-14 border-e bg-background sticky start-0 z-30" />
              <div className="flex">
                <DoctorHeaderRow
                  props={{
                    doctors: doctorSchedule.doctors,
                    doctorsWithoutAppointments: doctorSchedule.doctorsWithoutAppointments,
                    columnWidth
                  }}
                />
              </div>
            </div>
            <div className="relative flex">
              <TimeColumn props={{ hours: doctorSchedule.hours }} />
              <div className="flex">
                {doctorSchedule.doctors.map((doctor) => (
                  <DoctorColumn
                    key={doctor.id}
                    props={{
                      doctor,
                      hours: doctorSchedule.hours,
                      appointments: doctorSchedule.getAppointmentsByDoctor(
                        doctor.id
                      ),
                      isAppointmentsLoaded: doctorSchedule.isAppointmentsLoaded,
                      workingHours: doctorSchedule.workingHours,
                      selectedDate: doctorSchedule.selectedDate,
                      onTimeSlotClick: doctorSchedule.handleTimeSlotClick,
                      onAppointmentClick: doctorSchedule.handleAppointmentClick,
                      columnWidth
                    }}
                  />
                ))}
              </div>
              <CurrentTimeIndicator
                props={{
                  visibleHours: doctorSchedule.visibleHours,
                  isToday: doctorSchedule.isSelectedDateToday
                }}
              />
            </div>
          </div>
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
      </div>
      {doctorSchedule.isFullScreen && (
        <AnimatePresence>
          {!doctorSchedule.hideEscapeHint && (
            <motion.div
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute bottom-6 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 flex items-center gap-2 rounded-lg bg-foreground/90 px-4 py-2.5 text-sm text-background shadow-lg backdrop-blur-sm"
            >
              <kbd className="rounded bg-background/20 px-1.5 py-0.5 font-mono text-xs">
                Esc
              </kbd>
              <span>{t('bigCalendar.fullScreen.escapeHint')}</span>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
