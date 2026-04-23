export interface ChartMouseEvent {
  activePayload?: Array<{
    payload: {
      originalDate?: string;
      isMonthly?: boolean;
      label?: string;
      profit?: number;
    };
    value: number;
    name: string;
  }>;
}
