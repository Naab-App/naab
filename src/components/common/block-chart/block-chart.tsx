import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import { BlockChartColumn } from './block-chart-column';
import { BlockChartXAxis } from './block-chart-x-axis';
import { BlockChartYAxis } from './block-chart-y-axis';
import { type BlockChartProps } from './types';

const DEFAULT_BLOCK_SIZE = 22;
const DEFAULT_GAP = 3;

const getNiceStep = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return 1;
  }

  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const fraction = value / base;

  if (fraction <= 1) return base;
  if (fraction <= 2) return 2 * base;
  if (fraction <= 2.5) return 2.5 * base;
  if (fraction <= 5) return 5 * base;
  return 10 * base;
};

const calculateBlockScale = (maxValue: number) => {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { blockValue: 1, maxBlocks: 1 };
  }

  const targetBlocks = 12;
  const maxBlocksAllowed = 14;
  let blockValue = getNiceStep(maxValue / targetBlocks);
  let maxBlocks = Math.ceil(maxValue / blockValue);

  if (maxBlocks > maxBlocksAllowed) {
    blockValue = getNiceStep(maxValue / maxBlocksAllowed);
    maxBlocks = Math.ceil(maxValue / blockValue);
  }

  return { blockValue, maxBlocks };
};

export function BlockChart(props: BlockChartProps) {
  const { i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';

  const blockSize = props.blockSize ?? DEFAULT_BLOCK_SIZE;
  const gap = props.gap ?? DEFAULT_GAP;
  const showYAxis = props.showYAxis ?? true;
  const showXAxis = props.showXAxis ?? true;
  const yAxisPosition = props.yAxisPosition ?? 'end';

  const containerRef = useRef<HTMLDivElement>(null);
  const chartAreaRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      requestAnimationFrame(() => setContainerWidth(entry.contentRect.width));
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const yAxisWidth = showYAxis ? 32 : 0;
  const availableWidth = Math.max(0, containerWidth - yAxisWidth - gap);
  const columnPitch = blockSize + gap;
  const maxVisibleColumns = Math.max(
    1,
    Math.floor((availableWidth + gap) / columnPitch)
  );

  const visibleData = useMemo(() => {
    if (maxVisibleColumns === 0) return [];
    return props.data.slice(-maxVisibleColumns);
  }, [props.data, maxVisibleColumns]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const chartArea = chartAreaRef.current;
      if (!chartArea || visibleData.length === 0) return;

      const rect = chartArea.getBoundingClientRect();
      const x = isRtl ? rect.right - event.clientX : event.clientX - rect.left;
      const index = Math.floor(x / columnPitch);
      const clampedIndex = Math.max(0, Math.min(index, visibleData.length - 1));
      setActiveIndex(clampedIndex);
    },
    [columnPitch, visibleData.length, isRtl]
  );

  const handlePointerLeave = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const maxValue = useMemo(
    () =>
      visibleData.reduce((acc, dp) => {
        const total = dp.segments.reduce((sum, seg) => sum + seg.value, 0);
        return Math.max(acc, total);
      }, 0),
    [visibleData]
  );

  const scale = useMemo(() => calculateBlockScale(maxValue), [maxValue]);
  const blockValue = props.blockValue ?? scale.blockValue;
  const maxBlocks = props.maxBlocks ?? scale.maxBlocks;

  const chartHeight = maxBlocks * blockSize + (maxBlocks - 1) * gap;

  const defaultShowXLabel = () => true;
  const showXLabel = props.showXAxisLabel ?? defaultShowXLabel;

  const flexDirection = useMemo(() => {
    if (yAxisPosition === 'start') {
      return isRtl ? 'row-reverse' : 'row';
    }
    return isRtl ? 'row' : 'row-reverse';
  }, [isRtl, yAxisPosition]);

  if (containerWidth === 0) {
    return (
      <div ref={containerRef} className="w-full">
        <div
          className="animate-pulse rounded-xl bg-background-surface/70"
          style={{ height: chartHeight + 30 }}
        />
      </div>
    );
  }

  const yAxis = showYAxis ? (
    <BlockChartYAxis
      maxBlocks={maxBlocks}
      blockValue={blockValue}
      blockSize={blockSize}
      gap={gap}
      formatLabel={props.formatYAxisLabel}
      isRtl={isRtl}
      position={yAxisPosition}
    />
  ) : null;

  return (
    <div ref={containerRef} className="flex w-full flex-col" style={{ gap }}>
      <div className="flex" style={{ gap, flexDirection }}>
        {yAxis}
        <div
          ref={chartAreaRef}
          className="flex cursor-pointer"
          style={{ gap }}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          {visibleData.map((dataPoint, index) => (
            <BlockChartColumn
              key={`col-${dataPoint.label}-${index}`}
              dataPoint={dataPoint}
              blockSize={blockSize}
              gap={gap}
              maxBlocks={maxBlocks}
              blockValue={blockValue}
              isActive={activeIndex === index}
              isDimmed={activeIndex !== null && activeIndex !== index}
              renderTooltip={props.renderTooltip}
            />
          ))}
        </div>
      </div>
      {showXAxis ? (
        <div
          className="flex"
          style={{
            paddingInlineStart:
              (yAxisPosition === 'start' && !isRtl) ||
              (yAxisPosition === 'end' && isRtl)
                ? yAxisWidth + gap
                : 0,
            paddingInlineEnd:
              (yAxisPosition === 'end' && !isRtl) ||
              (yAxisPosition === 'start' && isRtl)
                ? yAxisWidth + gap
                : 0
          }}
        >
          <BlockChartXAxis
            data={visibleData}
            blockSize={blockSize}
            gap={gap}
            showLabel={showXLabel}
            activeIndex={activeIndex}
          />
        </div>
      ) : null}
    </div>
  );
}
