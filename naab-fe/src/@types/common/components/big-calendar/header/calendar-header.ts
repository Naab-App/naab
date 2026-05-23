import type { ReactNode } from 'react';
import type {
  BigCalendarProps,
  CalendarEvent
} from '@/@types/common/big-calendar';
import type { DateNavigatorProps } from '@/@types/common/components/big-calendar/header/date-navigator';
import type { FullScreenButtonProps } from '@/@types/common/components/big-calendar/header/fullscreen-button';
import type { RangeDaysSelectProps } from '@/@types/common/components/big-calendar/header/range-days-select';
import type { ViewSwitcherProps } from '@/@types/common/components/big-calendar/header/view-switcher';

export interface CalendarHeaderProps {
  events: CalendarEvent[];
  selectedEventIds: Set<CalendarEvent['id']>;
  deleteSelectedEvents: () => void;
  onEventsDelete?: BigCalendarProps['onEventsDelete'];
  showCountSection?: boolean;
  countValue?: number;
  countLabel?: string;
  headerClassName?: string;
  isFullScreen?: boolean;
  showDateNavigator: boolean;
  showViewSwitcher: boolean;
  showFullScreenButton: boolean;
  renderHeaderActions?: () => ReactNode;
  dateNavigatorProps: DateNavigatorProps;
  rangeDaysSelectProps: RangeDaysSelectProps;
  viewSwitcherProps: ViewSwitcherProps;
  fullScreenButtonProps: FullScreenButtonProps;
}
