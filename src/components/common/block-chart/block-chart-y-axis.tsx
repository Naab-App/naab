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

  // Determine if the axis is physically on the right
  // LTR + end = right
  // RTL + end = right (based on our new BlockChart logic)
  // LTR + start = left
  // RTL + start = right? No, RTL + start = right.
  // Wait, let's re-check BlockChart logic for 'start':
  // start -> isRtl ? 'row-reverse' : 'row'
  // LTR + start: 'row' -> Y-axis (item 1) is on the LEFT.
  // RTL + start: 'row-reverse' -> Y-axis (item 1) is on the LEFT?
  // In RTL, row-reverse starts from the LEFT. So item 1 is on the LEFT.
  // Wait, so start is always left? That's not right.

  // Let's re-re-check:
  // LTR: row (start->right), row-reverse (right->left)
  // RTL: row (right->left), row-reverse (left->right)

  // LTR + 'row': Item 1 is at 0px (LEFT).
  // LTR + 'row-reverse': Item 1 is at width (RIGHT).
  // RTL + 'row': Item 1 is at width (RIGHT).
  // RTL + 'row-reverse': Item 1 is at 0px (LEFT).

  // So:
  // (yAxisPosition === 'end')
  //   LTR: row-reverse -> Item 1 (Y-axis) is RIGHT.
  //   RTL: row -> Item 1 (Y-axis) is RIGHT.
  // (yAxisPosition === 'start')
  //   LTR: row -> Item 1 (Y-axis) is LEFT.
  //   RTL: row-reverse -> Item 1 (Y-axis) is LEFT.

  // So in all cases currently, Y-axis is physically on the RIGHT for 'end' and LEFT for 'start'.
  // If it's on the RIGHT, labels should be on its LEFT edge (next to columns).
  // If it's on the LEFT, labels should be on its RIGHT edge (next to columns).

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
            // If on right, align to left edge. If on left, align to right edge.
            // Using insetInlineStart/End to be RTL-friendly.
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
