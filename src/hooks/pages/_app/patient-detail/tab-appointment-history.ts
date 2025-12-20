import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CalendarEvent, CalendarUser } from '@/@types/common/big-calendar';

const MOCK_USERS: Array<Omit<CalendarUser, 'name'> & { nameKey: string }> = [
  {
    id: '1',
    nameKey: 'patientDetail.appointmentHistory.mock.users.ahmadHassan',
    picturePath: null
  },
  {
    id: '2',
    nameKey: 'patientDetail.appointmentHistory.mock.users.sarahAli',
    picturePath: null
  },
  {
    id: '3',
    nameKey: 'patientDetail.appointmentHistory.mock.users.omarKhaled',
    picturePath: null
  }
];

const today = new Date();
const currentMonth = today.getMonth();
const currentYear = today.getFullYear();

const MOCK_EVENTS: Array<
  Omit<CalendarEvent, 'title' | 'description' | 'user'> & {
    titleKey: string;
    descriptionKey: string;
    userId: string;
  }
> = [
  {
    id: 1,
    titleKey: 'patientDetail.appointmentHistory.mock.events.dentalCheckup.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.dentalCheckup.description',
    startDate: new Date(currentYear, currentMonth, 5, 9, 0).toISOString(),
    endDate: new Date(currentYear, currentMonth, 5, 10, 0).toISOString(),
    color: 'blue',
    userId: '1'
  },
  {
    id: 2,
    titleKey: 'patientDetail.appointmentHistory.mock.events.rootCanal.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.rootCanal.description',
    startDate: new Date(currentYear, currentMonth, 8, 14, 0).toISOString(),
    endDate: new Date(currentYear, currentMonth, 8, 16, 0).toISOString(),
    color: 'blue',
    userId: '2'
  },
  {
    id: 3,
    titleKey: 'patientDetail.appointmentHistory.mock.events.teethWhitening.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.teethWhitening.description',
    startDate: new Date(currentYear, currentMonth, 12, 11, 0).toISOString(),
    endDate: new Date(currentYear, currentMonth, 12, 12, 30).toISOString(),
    color: 'blue',
    userId: '3'
  },
  {
    id: 4,
    titleKey: 'patientDetail.appointmentHistory.mock.events.followUp.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.followUp.description',
    startDate: new Date(currentYear, currentMonth, 15, 10, 0).toISOString(),
    endDate: new Date(currentYear, currentMonth, 15, 10, 30).toISOString(),
    color: 'blue',
    userId: '1'
  },
  {
    id: 5,
    titleKey:
      'patientDetail.appointmentHistory.mock.events.bracesAdjustment.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.bracesAdjustment.description',
    startDate: new Date(currentYear, currentMonth, 18, 15, 0).toISOString(),
    endDate: new Date(currentYear, currentMonth, 18, 16, 0).toISOString(),
    color: 'blue',
    userId: '2'
  },
  {
    id: 6,
    titleKey:
      'patientDetail.appointmentHistory.mock.events.implantConsultation.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.implantConsultation.description',
    startDate: new Date(currentYear, currentMonth, 20, 9, 30).toISOString(),
    endDate: new Date(currentYear, currentMonth, 20, 11, 0).toISOString(),
    color: 'blue',
    userId: '3'
  },
  {
    id: 7,
    titleKey:
      'patientDetail.appointmentHistory.mock.events.multiDayTreatment.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.multiDayTreatment.description',
    startDate: new Date(currentYear, currentMonth, 22, 9, 0).toISOString(),
    endDate: new Date(currentYear, currentMonth, 22, 10, 30).toISOString(),
    color: 'blue',
    userId: '1'
  },
  {
    id: 8,
    titleKey:
      'patientDetail.appointmentHistory.mock.events.emergencyCare.title',
    descriptionKey:
      'patientDetail.appointmentHistory.mock.events.emergencyCare.description',
    startDate: new Date(
      currentYear,
      currentMonth,
      today.getDate(),
      14,
      0
    ).toISOString(),
    endDate: new Date(
      currentYear,
      currentMonth,
      today.getDate(),
      15,
      30
    ).toISOString(),
    color: 'blue',
    userId: '2'
  }
];

export function useTabAppointmentHistory() {
  const { t, i18n } = useTranslation();
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null
  );

  const { users, events } = useMemo(() => {
    const localizedUsers: CalendarUser[] = MOCK_USERS.map((user) => ({
      id: user.id,
      name: t(user.nameKey as never),
      picturePath: user.picturePath
    }));

    const userLookup = new Map(localizedUsers.map((user) => [user.id, user]));

    const localizedEvents: CalendarEvent[] = MOCK_EVENTS.map((event) => ({
      id: event.id,
      title: t(event.titleKey as never),
      description: t(event.descriptionKey as never),
      startDate: event.startDate,
      endDate: event.endDate,
      color: event.color,
      user: userLookup.get(event.userId) ?? localizedUsers[0]
    }));

    return { users: localizedUsers, events: localizedEvents };
  }, [t, i18n.language]);

  const handleEventPress = (event: CalendarEvent) => {
    setSelectedEvent(event);
  };

  const handleTimeSlotPress = (date: Date, hour: number, minute: number) => {
    console.log('Time slot pressed:', { date, hour, minute });
  };

  return {
    events,
    users,
    selectedEvent,
    handleEventPress,
    handleTimeSlotPress
  };
}
