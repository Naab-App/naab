export interface BlockChartSegment {
  value: number;
  color: string;
  label?: string;
}

export interface BlockChartDataPoint {
  segments: BlockChartSegment[];
  label: string;
  xAxisLabel?: string;
  metadata?: Record<string, unknown>;
}
