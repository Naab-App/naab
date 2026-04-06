import { useId } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/utils/common/cn';

const LINE_HIGH =
  'M 15 75 L 25 55 L 35 65 L 45 45 L 55 70 L 62 40 L 72 30 L 82 45 L 92 15';
const LINE_LOW =
  'M 15 82 L 25 78 L 35 80 L 45 76 L 55 81 L 62 75 L 72 73 L 82 77 L 92 70';
const AREA_CLOSE = ' L 92 85 L 15 85 Z';

export const TOTAL_VISITORS_CHART_OUTER_CLASSNAME =
  'relative w-full min-w-0 flex-none shrink-0 overflow-visible h-[200px] md:h-[280px]';

export const TOTAL_VISITORS_CHART_CLASSNAME =
  '!mx-0 !h-full !min-h-0 !w-full !overflow-visible flex aspect-auto justify-center text-xs min-w-0 [&_.recharts-surface]:overflow-visible [&_.recharts-wrapper]:overflow-visible [&_svg]:overflow-visible';

export const TOTAL_VISITORS_CHART_LOADING_FRAME_CLASSNAME = cn(
  TOTAL_VISITORS_CHART_OUTER_CLASSNAME,
  TOTAL_VISITORS_CHART_CLASSNAME,
  'items-center overflow-visible'
);

interface LoadingChartLineProps {
  className?: string;
}

export function LoadingChartLine(props: LoadingChartLineProps) {
  const safeId = useId().replace(/:/g, '');
  const lineGradientId = `${safeId}-line`;
  const areaGradientId = `${safeId}-area`;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-hidden={true}
      className={cn(
        'size-24 shrink-0 text-primary md:size-28',
        props.className
      )}
    >
      <defs>
        <linearGradient id={lineGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={areaGradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <motion.path
        fill={`url(#${areaGradientId})`}
        initial={{ d: `${LINE_HIGH}${AREA_CLOSE}`, opacity: 0.85 }}
        animate={{
          d: [`${LINE_HIGH}${AREA_CLOSE}`, `${LINE_LOW}${AREA_CLOSE}`],
          opacity: [0.85, 0.45]
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut'
        }}
      />
      <motion.path
        fill="none"
        stroke={`url(#${lineGradientId})`}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ d: LINE_HIGH, opacity: 0.9 }}
        animate={{ d: [LINE_HIGH, LINE_LOW], opacity: [0.9, 0.5] }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut'
        }}
      />
    </svg>
  );
}
