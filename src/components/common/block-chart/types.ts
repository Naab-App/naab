import type { ReactNode } from 'react';
import type { BlockChartDataPoint } from '@/@types/common/components/block-chart/types';

export type {
  BlockChartDataPoint,
  BlockChartSegment
} from '@/@types/common/components/block-chart/types';

export interface BlockChartProps {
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
}

export interface BlockChartColumnProps {
  dataPoint: BlockChartDataPoint;
  blockSize: number;
  gap: number;
  maxBlocks: number;
  blockValue: number;
  isActive: boolean;
  isDimmed: boolean;
  disableAnimations?: boolean;
  renderTooltip?: (dataPoint: BlockChartDataPoint) => ReactNode;
}

export interface BlockChartBlockProps {
  color: string;
  size: number;
  radius: number;
}

export interface BlockChartYAxisProps {
  maxBlocks: number;
  blockValue: number;
  blockSize: number;
  gap: number;
  formatLabel?: (value: number) => string;
  isRtl?: boolean;
  position?: 'start' | 'end';
}

export interface BlockChartXAxisProps {
  data: BlockChartDataPoint[];
  blockSize: number;
  gap: number;
  showLabel: (dataPoint: BlockChartDataPoint, index: number) => boolean;
  activeIndex: number | null;
  disableAnimations?: boolean;
}
