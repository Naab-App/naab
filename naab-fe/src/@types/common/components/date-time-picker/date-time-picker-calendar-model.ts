export interface DateTimePickerCalendarModel {
  currentMonth: Date;
  monthName: string;
  daysInMonth: number;
  prevMonthTrailingDays: number[];
  nextMonthLeadingDays: number[];
  prevMonth: () => void;
  nextMonth: () => void;
  isSelectedDay: (day: number, monthOffset?: number) => boolean;
  isToday: (day: number, monthOffset?: number) => boolean;
  handleDateSelect: (day: number) => void;
  handleDateSelectWithOffset: (day: number, monthOffset: number) => void;
}
