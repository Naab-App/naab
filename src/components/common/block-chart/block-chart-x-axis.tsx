import { type BlockChartXAxisProps } from './types';

export function BlockChartXAxis(props: BlockChartXAxisProps) {
  const blockPitch = props.blockSize + props.gap;
  const labelClassName = props.disableAnimations
    ? 'absolute flex justify-center overflow-visible whitespace-nowrap text-[9px] font-medium'
    : 'absolute flex justify-center overflow-visible whitespace-nowrap text-[9px] font-medium transition-colors';

  return (
    <div className="relative mt-2 h-3 w-full">
      {props.data.map((dataPoint, index) => {
        const shouldShow = props.showLabel(dataPoint, index);
        if (!shouldShow) return null;

        const isActive = props.activeIndex === index;

        return (
          <div
            key={`x-label-${dataPoint.label}-${index}`}
            className={labelClassName}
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
