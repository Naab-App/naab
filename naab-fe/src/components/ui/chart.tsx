import * as React from 'react';
import { cn } from '@/utils/common/cn';

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
  };
};

interface ChartContextProps {
  config: ChartConfig;
}

const ChartContext = React.createContext<ChartContextProps | null>(null);

function ChartContainer(props: {
  id?: string;
  className?: string;
  children: React.ReactElement;
  config: ChartConfig;
  dir?: 'ltr' | 'rtl';
  resizeDebounceMs?: number;
  fixedHeight?: number;
  edgeBleed?: boolean;
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${props.id || uniqueId.replace(/:/g, '')}`;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const sizeRef = React.useRef({ width: 0, height: 0 });
  const isFirstRef = React.useRef(true);
  const resizeRafRef = React.useRef<number | null>(null);
  const resizeTimeoutRef = React.useRef<number | null>(null);
  const pendingSizeRef = React.useRef<{ width: number; height: number } | null>(
    null
  );

  const commitSize = React.useCallback(
    (next: { width: number; height: number }) => {
      const current = sizeRef.current;
      if (current.width === next.width && current.height === next.height) {
        return;
      }

      sizeRef.current = next;
      setSize(next);
    },
    []
  );

  React.useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || !isFirstRef.current) return;
    const { width, height } = el.getBoundingClientRect();
    const nextHeight =
      props.fixedHeight !== undefined ? props.fixedHeight : Math.round(height);
    if (width > 0 && nextHeight > 0) {
      isFirstRef.current = false;
      commitSize({ width: Math.round(width), height: nextHeight });
    }
  }, [commitSize]);

  React.useEffect(() => {
    if (props.fixedHeight === undefined) return;

    const el = containerRef.current;
    if (!el) return;

    const { width } = el.getBoundingClientRect();
    if (width <= 0) return;

    commitSize({ width: Math.round(width), height: props.fixedHeight });
  }, [commitSize, props.fixedHeight]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const flushPendingSize = () => {
      const pendingSize = pendingSizeRef.current;
      if (!pendingSize) return;

      pendingSizeRef.current = null;
      commitSize(pendingSize);
    };

    const cancelScheduledResize = () => {
      if (resizeRafRef.current !== null) {
        window.cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }
      if (resizeTimeoutRef.current !== null) {
        window.clearTimeout(resizeTimeoutRef.current);
        resizeTimeoutRef.current = null;
      }
    };

    const scheduleResizeCommit = () => {
      if (props.resizeDebounceMs && props.resizeDebounceMs > 0) {
        if (resizeTimeoutRef.current !== null) {
          window.clearTimeout(resizeTimeoutRef.current);
        }

        resizeTimeoutRef.current = window.setTimeout(() => {
          resizeTimeoutRef.current = null;
          flushPendingSize();
        }, props.resizeDebounceMs);

        return;
      }

      if (resizeRafRef.current !== null) return;

      resizeRafRef.current = window.requestAnimationFrame(() => {
        resizeRafRef.current = null;
        flushPendingSize();
      });
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width <= 0) return;

      const resolvedHeight =
        props.fixedHeight !== undefined
          ? props.fixedHeight
          : height <= 0
            ? 0
            : Math.round(height);
      if (resolvedHeight <= 0) return;

      const next = { width: Math.round(width), height: resolvedHeight };

      if (isFirstRef.current) {
        isFirstRef.current = false;
        commitSize(next);

        return;
      }

      const current = sizeRef.current;
      const shouldDelayShrink =
        props.resizeDebounceMs &&
        props.resizeDebounceMs > 0 &&
        (next.width < current.width || next.height < current.height);

      if (!shouldDelayShrink) {
        cancelScheduledResize();
        pendingSizeRef.current = null;
        commitSize(next);

        return;
      }

      pendingSizeRef.current = next;
      scheduleResizeCommit();
    });

    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelScheduledResize();
      pendingSizeRef.current = null;
    };
  }, [commitSize, props.resizeDebounceMs, props.fixedHeight]);

  const fixedHeightStyle =
    props.fixedHeight !== undefined
      ? ({
          height: props.fixedHeight,
          minHeight: props.fixedHeight
        } as const)
      : undefined;

  return (
    <ChartContext.Provider value={{ config: props.config }}>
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
    </ChartContext.Provider>
  );
}

function ChartStyle(props: { id: string; config: ChartConfig }) {
  const colorConfig = Object.entries(props.config).filter(
    ([, config]) => config.color
  );

  if (!colorConfig.length) {
    return null;
  }

  const styles = `:root [data-chart=${props.id}] {
${colorConfig
  .map(([key, itemConfig]) =>
    itemConfig.color ? `  --color-${key}: ${itemConfig.color};` : null
  )
  .join('\n')}
}`;

  return <style>{styles}</style>;
}

export { ChartContainer };
