import { useId } from 'react';

const LINE_HIGH =
  'M 15 75 L 25 55 L 35 65 L 45 45 L 55 70 L 62 40 L 72 30 L 82 45 L 92 15';
const LINE_LOW =
  'M 15 82 L 25 78 L 35 80 L 45 76 L 55 81 L 62 75 L 72 73 L 82 77 L 92 70';
const AREA_CLOSE = ' L 92 85 L 15 85 Z';

export const LOADING_CHART_PULSE_TRANSITION = {
  duration: 1.5,
  repeat: Infinity,
  repeatType: 'reverse' as const,
  ease: 'easeInOut' as const
};

export function useLoadingChartLine() {
  const areaGradientId = `${useId().replace(/:/g, '')}-area`;

  return {
    areaGradientId,
    areaPathHigh: `${LINE_HIGH}${AREA_CLOSE}`,
    areaPathLow: `${LINE_LOW}${AREA_CLOSE}`,
    lineHigh: LINE_HIGH,
    lineLow: LINE_LOW
  };
}
