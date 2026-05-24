import * as React from 'react';
import { cn } from '@/utils/common/cn';

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  };
};

function ChartContainer(props: {
  id?: string;
  className?: string;
  children: React.ReactElement;
  config: ChartConfig;
  dir?: 'ltr' | 'rtl';
  fixedHeight?: number;
  edgeBleed?: boolean;
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${props.id || uniqueId.replace(/:/g, '')}`;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });

  React.useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const roundedWidth = Math.round(width);
      if (roundedWidth <= 0) return;

      const resolvedHeight =
        props.fixedHeight !== undefined
          ? props.fixedHeight
          : Math.round(height);
      if (resolvedHeight <= 0) return;

      setSize((current) =>
        current.width === roundedWidth && current.height === resolvedHeight
          ? current
          : { width: roundedWidth, height: resolvedHeight }
      );
    };

    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);

    return () => observer.disconnect();
  }, [props.fixedHeight]);

  const fixedHeightStyle =
    props.fixedHeight !== undefined
      ? ({
          height: props.fixedHeight,
          minHeight: props.fixedHeight
        } as const)
      : undefined;

  return (
    <div
      ref={containerRef}
      data-slot="chart"
      data-chart={chartId}
      dir={props.dir}
      style={fixedHeightStyle}
      className={cn(
        props.edgeBleed === false
          ? 'mx-0 w-full min-w-0'
          : 'mx-[-25px] !w-[102%]',
        '[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke="#ccc"]]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-polar-grid_[stroke="#ccc"]]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke="#ccc"]]:stroke-border flex aspect-video justify-center text-xs [&_.recharts-dot[stroke="#fff"]]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke="#fff"]]:stroke-transparent [&_.recharts-surface]:outline-hidden',
        props.className
      )}
    >
      <ChartStyle id={chartId} config={props.config} />
      {size.width > 0 && size.height > 0
        ? React.cloneElement(
            props.children as React.ReactElement<{
              width?: number;
              height?: number;
            }>,
            { width: size.width, height: size.height }
          )
        : null}
    </div>
  );
}

function ChartStyle(props: { id: string; config: ChartConfig }) {
  const cssVars = Object.entries(props.config).flatMap(([key, item]) =>
    item.color ? [`  --color-${key}: ${item.color};`] : []
  );

  if (!cssVars.length) {
    return null;
  }

  return (
    <style>{`:root [data-chart=${props.id}] {\n${cssVars.join('\n')}\n}`}</style>
  );
}

export { ChartContainer };
