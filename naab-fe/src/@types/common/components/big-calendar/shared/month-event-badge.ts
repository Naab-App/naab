import type { CSSProperties } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';

export type MonthEventBadgeVariant = 'default' | 'month-cell';

export type BadgeHeightTier = 'tiny' | 'small' | 'medium' | 'large';

export type BadgeLayout = 'full' | 'compact' | 'minimal';

export interface MonthEventBadgeProps {
  event: CalendarEvent;
  variant?: MonthEventBadgeVariant;
  className?: string;
  style?: CSSProperties;
  showPersonBadge?: boolean;
  enableHoverState?: boolean;
  showDragHoverIndicator?: boolean;
  showFocusRing?: boolean;
  displayTitle?: string | null;
  displayStartDate?: string;
  displayEndDate?: string;
  previewDeltaMinutes?: number;
  previewResizeDeltaMinutes?: number;
  previewResizeTopDeltaMinutes?: number;
}
