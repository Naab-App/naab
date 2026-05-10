import { useMemo } from 'react';
import { BlockChartBlock } from '@/components/common/block-chart/block-chart-block';
import type { BlockChartColumnProps } from '@/components/common/block-chart/types';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';

export function BlockChartColumn(props: BlockChartColumnProps) {
  const radius = useMemo(
    () => Math.max(3, Math.floor(props.blockSize * 0.18)),
    [props.blockSize]
  );

  const { blocks, emptySpace, maxHeight } = useMemo(() => {
    const totalValue = props.dataPoint.segments.reduce(
      (sum, seg) => sum + seg.value,
      0
    );
    const totalBlocks = Math.min(
      props.maxBlocks,
      Math.max(0, Math.ceil(totalValue / props.blockValue))
    );

    const blockStack: Array<{ color: string; key: string }> = [];
    let remainingBlocks = totalBlocks;

    for (const segment of props.dataPoint.segments) {
      const segmentBlocks = Math.min(
        remainingBlocks,
        Math.max(0, Math.round(segment.value / props.blockValue))
      );
      for (let i = 0; i < segmentBlocks; i++) {
        blockStack.push({
          color: segment.color,
          key: `${segment.label || segment.color}-${i}`
        });
      }
      remainingBlocks -= segmentBlocks;
    }

    const maxHeight =
      props.maxBlocks * props.blockSize + (props.maxBlocks - 1) * props.gap;
    const stackHeight =
      totalBlocks > 0
        ? totalBlocks * props.blockSize + (totalBlocks - 1) * props.gap
        : 0;
    const emptySpace = maxHeight - stackHeight;

    return { blocks: blockStack, emptySpace, maxHeight };
  }, [
    props.blockSize,
    props.blockValue,
    props.dataPoint,
    props.gap,
    props.maxBlocks
  ]);

  const showTooltip = Boolean(props.renderTooltip && props.isActive);
  const tooltipStyle = props.disableAnimations
    ? { animation: 'none', transition: 'none' }
    : undefined;

  return (
    <div
      className="relative flex flex-col-reverse"
      style={{
        gap: props.gap,
        opacity: props.isDimmed ? 0.4 : 1,
        transition: props.disableAnimations ? 'none' : 'opacity 120ms ease-out',
        minHeight: maxHeight
      }}
    >
      {blocks.map((block) => (
        <BlockChartBlock
          key={block.key}
          color={block.color}
          size={props.blockSize}
          radius={radius}
        />
      ))}
      {showTooltip ? (
        <Tooltip open>
          <TooltipTrigger
            className="absolute"
            style={{
              top: emptySpace,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 1,
              height: 1
            }}
          />
          <TooltipContent
            side="top"
            align="center"
            sideOffset={8}
            style={tooltipStyle}
            className="pointer-events-none min-w-48 overflow-hidden rounded-xl border-border-subtle bg-popover/95 p-0 shadow-xl shadow-black/10 backdrop-blur-sm **:data-[slot=tooltip-viewport]:p-0"
          >
            {props.renderTooltip?.(props.dataPoint)}
          </TooltipContent>
        </Tooltip>
      ) : null}
    </div>
  );
}
