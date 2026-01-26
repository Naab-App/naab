import { useMemo } from 'react';

import { type BlockChartYAxisProps } from './types';

const getGridStep = (maxBlocks: number) => {
  if (maxBlocks <= 6) {
    return 1;
  }
  if (maxBlocks <= 10) {
    return 2;
  }
  return 2;
};

export function BlockChartYAxis(props: BlockChartYAxisProps) {
  const gridStep = getGridStep(props.maxBlocks);
  const isRtl = props.isRtl ?? false;
  const position = props.position ?? 'end';

  const isPhysicallyRight = position === 'end';

  const labels = useMemo(() => {
    const result: Array<{ value: number; position: number }> = [];
    for (let i = gridStep; i <= props.maxBlocks; i += gridStep) {
      const value = i * props.blockValue;
      const position =
        props.maxBlocks * props.blockSize +
        (props.maxBlocks - 1) * props.gap -
        (i * props.blockSize + (i - 1) * props.gap);
      result.push({ value, position });
    }
    if (
      result.length > 0 &&
      result[result.length - 1].value !== props.maxBlocks * props.blockValue
    ) {
      const value = props.maxBlocks * props.blockValue;
      const position = 0;
      result.push({ value, position });
    }
    return result;
  }, [props.maxBlocks, props.blockValue, props.blockSize, props.gap, gridStep]);

  const defaultFormat = (value: number) => {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
    }
    return String(value);
  };

  const formatLabel = props.formatLabel || defaultFormat;

  return (
    <div
      className="relative flex shrink-0 flex-col"
      style={{
        height:
          props.maxBlocks * props.blockSize + (props.maxBlocks - 1) * props.gap,
        width: 22
      }}
    >
      {labels.map((label) => (
        <span
          key={label.value}
          className="absolute text-[10px] font-semibold text-text-tertiary"
          style={{
            top: label.position,
            insetInlineStart: isPhysicallyRight
              ? isRtl
                ? 0
                : 'auto'
              : isRtl
                ? 'auto'
                : 0,
            insetInlineEnd: isPhysicallyRight
              ? isRtl
                ? 0
                : 'auto'
              : isRtl
                ? 'auto'
                : 0
          }}
        >
          {formatLabel(label.value)}
        </span>
      ))}
    </div>
  );
}
