import type { BlockChartBlockProps } from '@/components/common/block-chart/types';

export function BlockChartBlock(props: BlockChartBlockProps) {
  return (
    <div
      className="shrink-0"
      style={{
        width: props.size,
        height: props.size,
        backgroundColor: props.color,
        borderRadius: props.radius
      }}
    />
  );
}
