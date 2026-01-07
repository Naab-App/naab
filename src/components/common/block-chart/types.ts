import { type ReactNode } from 'react';

export type BlockChartSegment = {
  value: number;
  color: string;
  label?: string;
};

export type BlockChartDataPoint = {
  segments: BlockChartSegment[];
  label: string;
  xAxisLabel?: string;
  metadata?: Record<string, unknown>;
};

export type BlockChartProps = {
  data: BlockChartDataPoint[];
  blockSize?: number;
  gap?: number;
  maxBlocks?: number;
  yAxisPosition?: 'start' | 'end';
  showYAxis?: boolean;
  showXAxis?: boolean;
  disableAnimations?: boolean;
  formatYAxisLabel?: (value: number) => string;
  showXAxisLabel?: (dataPoint: BlockChartDataPoint, index: number) => boolean;
  renderTooltip?: (dataPoint: BlockChartDataPoint) => ReactNode;
  blockValue?: number;
  onMouseLeave?: () => void;
};

export type BlockChartColumnProps = {
  dataPoint: BlockChartDataPoint;
  blockSize: number;
  gap: number;
  maxBlocks: number;
  blockValue: number;
  isActive: boolean;
  isDimmed: boolean;
  disableAnimations?: boolean;
  renderTooltip?: (dataPoint: BlockChartDataPoint) => ReactNode;
};

export type BlockChartBlockProps = {
  color: string;
  size: number;
  radius: number;
};

export type BlockChartYAxisProps = {
  maxBlocks: number;
  blockValue: number;
  blockSize: number;
  gap: number;
  formatLabel?: (value: number) => string;
  isRtl?: boolean;
  position?: 'start' | 'end';
};

export type BlockChartXAxisProps = {
  data: BlockChartDataPoint[];
  blockSize: number;
  gap: number;
  showLabel: (dataPoint: BlockChartDataPoint, index: number) => boolean;
  activeIndex: number | null;
  disableAnimations?: boolean;
};
