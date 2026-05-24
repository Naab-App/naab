import { motion } from 'motion/react';
import {
  LOADING_CHART_PULSE_TRANSITION,
  useLoadingChartLine
} from '@/hooks/pages/_app/dashboard/loading-chart-line';
import { cn } from '@/utils/common/cn';

interface LoadingChartLineProps {
  className?: string;
}

export function LoadingChartLine(props: LoadingChartLineProps) {
  const loadingChartLine = useLoadingChartLine();

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      className={cn(
        'size-24 shrink-0 text-primary md:size-28',
        props.className
      )}
    >
      <defs>
        <linearGradient
          id={loadingChartLine.areaGradientId}
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <motion.path
        fill={`url(#${loadingChartLine.areaGradientId})`}
        initial={{ d: loadingChartLine.areaPathHigh, opacity: 0.85 }}
        animate={{
          d: [loadingChartLine.areaPathHigh, loadingChartLine.areaPathLow],
          opacity: [0.85, 0.45]
        }}
        transition={LOADING_CHART_PULSE_TRANSITION}
      />
      <motion.path
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ d: loadingChartLine.lineHigh, opacity: 0.9 }}
        animate={{
          d: [loadingChartLine.lineHigh, loadingChartLine.lineLow],
          opacity: [0.9, 0.5]
        }}
        transition={LOADING_CHART_PULSE_TRANSITION}
      />
    </svg>
  );
}
