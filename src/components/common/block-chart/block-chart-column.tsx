import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';

import { BlockChartBlock } from './block-chart-block';
import { type BlockChartColumnProps } from './types';

export function BlockChartColumn(props: BlockChartColumnProps) {
  const radius = Math.max(3, Math.floor(props.blockSize * 0.18));
  const totalValue = props.dataPoint.segments.reduce(
    (sum, seg) => sum + seg.value,
    0
  );
  const totalBlocks = Math.min(
    props.maxBlocks,
    Math.max(0, Math.ceil(totalValue / props.blockValue))
  );

  const blocks: Array<{ color: string; key: string }> = [];
  let remainingBlocks = totalBlocks;

  for (const segment of props.dataPoint.segments) {
    const segmentBlocks = Math.min(
      remainingBlocks,
      Math.max(0, Math.round(segment.value / props.blockValue))
    );
    for (let i = 0; i < segmentBlocks; i++) {
      blocks.push({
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

  if (props.renderTooltip) {
    return (
      <div
        className="relative flex flex-col-reverse"
        style={{
          gap: props.gap,
          opacity: props.isDimmed ? 0.4 : 1,
          transition: 'opacity 120ms ease-out',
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
        <Tooltip open={props.isActive}>
          <TooltipTrigger asChild>
            <div
              className="absolute"
              style={{
                top: emptySpace,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 1,
                height: 1
              }}
            />
          </TooltipTrigger>
          <TooltipContent
            side="top"
            align="center"
            sideOffset={8}
            className="pointer-events-none min-w-[180px] rounded-xl px-3 py-2.5 shadow-xl ring-1 ring-white/10"
          >
            {props.renderTooltip(props.dataPoint)}
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col-reverse"
      style={{
        gap: props.gap,
        opacity: props.isDimmed ? 0.4 : 1,
        transition: 'opacity 120ms ease-out',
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
    </div>
  );
}
