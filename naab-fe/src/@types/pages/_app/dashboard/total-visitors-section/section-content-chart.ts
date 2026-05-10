export interface ChartMouseEvent {
  activeTooltipIndex?: number | string | null;
  activeIndex?: number | string | null;
  isTooltipActive?: boolean;
  activePayload?: Array<{
    payload: {
      originalDate?: string;
      isMonthly?: boolean;
      label?: string;
      profit?: number | string;
    };
    value: number;
    name: string;
  }>;
}
