import { type BlockChartXAxisProps } from './types';

export function BlockChartXAxis(props: BlockChartXAxisProps) {
  const blockPitch = props.blockSize + props.gap;

  return (
    <div className="relative h-3 w-full mt-2">
      {props.data.map((dataPoint, index) => {
        const shouldShow = props.showLabel(dataPoint, index);
        if (!shouldShow) return null;

        const isActive = props.activeIndex === index;

        return (
          <div
            key={`x-label-${dataPoint.label}-${index}`}
            className="absolute flex justify-center overflow-visible whitespace-nowrap text-[9px] font-medium transition-colors"
            style={{
              insetInlineStart: index * blockPitch + props.blockSize / 2,
              width: 0
            }}
          >
            <span
              style={{
                color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)'
              }}
            >
              {dataPoint.xAxisLabel || dataPoint.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
