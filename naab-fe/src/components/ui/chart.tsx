import * as React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import * as RechartsPrimitive from 'recharts';
import type {
  DefaultLegendContentProps,
  LegendPayload,
  TooltipContentProps,
  TooltipPayload,
  TooltipPayloadEntry
} from 'recharts';
import { type Format, NumberFlow } from '@/components/ui/number-flow';
import { cn } from '@/utils/common/cn';

const THEMES = { light: '', dark: '.dark' } as const;

export type ChartConfig = {
  [k in string]: {
    label?: React.ReactNode;
    icon?: React.ComponentType;
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  );
};

interface ChartContextProps {
  config: ChartConfig;
}

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);

  if (!context) {
    throw new Error('useChart must be used within a <ChartContainer />');
  }

  return context;
}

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
    ([, config]) => config.theme || config.color
  );

  if (!colorConfig.length) {
    return null;
  }

  const styles = Object.entries(THEMES)
    .map(
      ([theme, prefix]) => `
${prefix} [data-chart=${props.id}] {
${colorConfig
  .map(([key, itemConfig]) => {
    const color =
      itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ||
      itemConfig.color;

    return color ? `  --color-${key}: ${color};` : null;
  })
  .join('\n')}
}
`
    )
    .join('\n');

  return <style>{styles}</style>;
}

const ChartTooltip = RechartsPrimitive.Tooltip;

interface ChartTooltipExtraProps {
  className?: string;
  color?: string;
  hideLabel?: boolean;
  hideIndicator?: boolean;
  indicator?: 'line' | 'dot' | 'dashed';
  nameKey?: string;
  labelKey?: string;
}

function ChartTooltipContent(
  props: Omit<TooltipContentProps<number, string>, 'formatter'> &
    ChartTooltipExtraProps & {
      formatter?:
        | NonNullable<TooltipContentProps<number, string>['formatter']>
        | ((value: number) => React.ReactNode);
    }
) {
  const { config } = useChart();
  const {
    active,
    payload,
    className,
    indicator = 'dot',
    hideLabel = false,
    hideIndicator = false,
    label,
    labelFormatter,
    labelClassName,
    formatter,
    color,
    nameKey,
    labelKey
  } = props;

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) {
      return null;
    }

    const [item] = payload;
    const key = `${labelKey || item?.dataKey || item?.name || 'value'}`;
    const itemConfig = getPayloadConfigFromPayload(config, item, key);
    const value =
      !labelKey && typeof label === 'string'
        ? config[label as keyof typeof config]?.label || label
        : itemConfig?.label;

    if (labelFormatter) {
      return (
        <div className={cn('font-medium', labelClassName)}>
          {labelFormatter(value as string, payload)}
        </div>
      );
    }

    if (!value) {
      return null;
    }

    return <div className={cn('font-medium', labelClassName)}>{value}</div>;
  }, [
    label,
    labelFormatter,
    payload,
    hideLabel,
    labelClassName,
    config,
    labelKey
  ]);

  if (!active || !payload?.length) {
    return null;
  }

  const nestLabel = payload.length === 1 && indicator !== 'dot';

  return (
    <div
      className={cn(
        'border-border/50 bg-background grid min-w-[8rem] items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl',
        className
      )}
    >
      {!nestLabel ? tooltipLabel : null}
      <div className="grid gap-1.5">
        {payload
          .filter((item: TooltipPayloadEntry) => item.type !== 'none')
          .map((item: TooltipPayloadEntry, index: number) => {
            const key = `${nameKey || item.name || item.dataKey || 'value'}`;
            const itemConfig = getPayloadConfigFromPayload(config, item, key);
            const indicatorColor = color || item.payload.fill || item.color;

            return (
              <div
                key={String(item.dataKey ?? item.name ?? index)}
                className={cn(
                  '[&>svg]:text-muted-foreground flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5',
                  indicator === 'dot' && 'items-center'
                )}
              >
                {formatter && item?.value !== undefined && item.name ? (
                  (
                    formatter as NonNullable<
                      TooltipContentProps<number, string>['formatter']
                    >
                  )(
                    item.value as number,
                    typeof item.name === 'number'
                      ? String(item.name)
                      : item.name,
                    item,
                    index,
                    payload
                  )
                ) : (
                  <>
                    {itemConfig?.icon ? (
                      <itemConfig.icon />
                    ) : (
                      !hideIndicator && (
                        <div
                          className={cn(
                            'shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)',
                            {
                              'h-2.5 w-2.5': indicator === 'dot',
                              'w-1': indicator === 'line',
                              'w-0 border-[1.5px] border-dashed bg-transparent':
                                indicator === 'dashed',
                              'my-0.5': nestLabel && indicator === 'dashed'
                            }
                          )}
                          style={
                            {
                              '--color-bg': indicatorColor,
                              '--color-border': indicatorColor
                            } as React.CSSProperties
                          }
                        />
                      )
                    )}
                    <div
                      className={cn(
                        'flex flex-1 justify-between leading-[1.5]',
                        nestLabel ? 'items-end' : 'items-center'
                      )}
                    >
                      <div className="grid gap-1.5">
                        {nestLabel ? tooltipLabel : null}
                        <span className="text-muted-foreground">
                          {itemConfig?.label || item.name}
                        </span>
                      </div>
                      {item.value && (
                        <span className="text-foreground font-mono font-medium tabular-nums">
                          {typeof formatter === 'function'
                            ? (formatter as (value: number) => React.ReactNode)(
                                item.value as number
                              )
                            : (item.value as number).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

interface CursorFollowingChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayload;
  label?: string;
  coordinate?: { x: number; y: number };
  config: ChartConfig;
  numberFormat?: Format;
  indicator?: 'line' | 'dot' | 'dashed';
  hideLabel?: boolean;
  labelFormatter?: (label: string, payload?: TooltipPayload) => string;
}

function CursorFollowingChartTooltip(props: CursorFollowingChartTooltipProps) {
  const {
    active,
    payload,
    label,
    coordinate,
    config,
    numberFormat,
    indicator = 'dot',
    hideLabel = false,
    labelFormatter
  } = props;

  const lastPosition = React.useRef({ x: 0, y: 0 });
  const [displayedPayload, setDisplayedPayload] = React.useState<
    typeof payload | null
  >(null);
  const [displayedLabel, setDisplayedLabel] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    if (coordinate) {
      lastPosition.current = { x: coordinate.x, y: coordinate.y };
    }
  }, [coordinate]);

  React.useEffect(() => {
    if (active && payload?.length) {
      setDisplayedPayload(payload);
      setDisplayedLabel(label ?? null);
    }
  }, [active, payload, label]);

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !displayedPayload?.length) {
      return null;
    }

    const labelValue = displayedLabel;
    if (!labelValue) return null;

    const formattedLabel = labelFormatter
      ? labelFormatter(labelValue, displayedPayload)
      : labelValue;

    return <div className="font-medium">{formattedLabel}</div>;
  }, [displayedPayload, displayedLabel, hideLabel, labelFormatter]);

  const nestLabel = displayedPayload?.length === 1 && indicator !== 'dot';

  const payloadKeys = Object.keys(config);

  return createPortal(
    <motion.div
      className="pointer-events-none fixed z-50 rounded-md bg-background-surface px-2.5 py-1.5 text-xs shadow-md border border-border min-w-32"
      style={{
        left: coordinate?.x ?? lastPosition.current.x,
        top: (coordinate?.y ?? lastPosition.current.y) - 72
      }}
      initial={false}
      animate={{
        opacity: active ? 1 : 0,
        y: active ? 0 : 4,
        x: '-50%'
      }}
      transition={{ duration: 0.05, ease: 'easeOut' }}
    >
      <div className="grid items-start gap-1.5">
        {!nestLabel ? tooltipLabel : null}
        <div className="grid gap-1.5">
          {payloadKeys.map((key) => {
            const itemConfig = config[key];
            const payloadItem = displayedPayload?.find(
              (p: TooltipPayloadEntry) => p.dataKey === key || p.name === key
            );
            const indicatorColor = itemConfig?.color || payloadItem?.color;

            return (
              <div
                key={key}
                className={cn(
                  '[&>svg]:text-muted-foreground flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5',
                  indicator === 'dot' && 'items-center'
                )}
              >
                <div
                  className={cn('shrink-0 rounded-xs', {
                    'h-2.5 w-2.5': indicator === 'dot',
                    'w-1': indicator === 'line',
                    'w-0 border-[1.5px] border-dashed bg-transparent':
                      indicator === 'dashed',
                    'my-0.5': nestLabel && indicator === 'dashed'
                  })}
                  style={{
                    backgroundColor:
                      indicator !== 'dashed' ? indicatorColor : undefined,
                    borderColor:
                      indicator === 'dashed' ? indicatorColor : undefined
                  }}
                />
                <div
                  className={cn(
                    'flex flex-1 justify-between leading-[1.5]',
                    nestLabel ? 'items-end' : 'items-center'
                  )}
                >
                  <div className="grid gap-1.5">
                    {nestLabel ? tooltipLabel : null}
                    <span className="text-muted-foreground">
                      {itemConfig?.label || key}
                    </span>
                  </div>
                  {payloadItem?.value !== undefined && (
                    <NumberFlow
                      value={payloadItem.value as number}
                      format={numberFormat}
                      animated={false}
                      className="text-foreground font-mono font-medium tabular-nums"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>,
    document.body
  );
}

const ChartLegend = RechartsPrimitive.Legend;

function ChartLegendContent(
  props: React.ComponentProps<'div'> &
    Pick<DefaultLegendContentProps, 'payload' | 'verticalAlign'> & {
      hideIcon?: boolean;
      nameKey?: string;
    }
) {
  const { config } = useChart();
  const {
    className,
    hideIcon = false,
    payload,
    verticalAlign = 'bottom',
    nameKey
  } = props;

  if (!payload?.length) {
    return null;
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center gap-4',
        verticalAlign === 'top' ? 'pb-3' : 'pt-3',
        className
      )}
    >
      {payload
        .filter((item: LegendPayload) => item.type !== 'none')
        .map((item: LegendPayload) => {
          const key = `${nameKey || item.dataKey || 'value'}`;
          const itemConfig = getPayloadConfigFromPayload(config, item, key);

          return (
            <div
              key={item.value}
              className="[&>svg]:text-muted-foreground flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3"
            >
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <div
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{
                    backgroundColor: item.color
                  }}
                />
              )}
              {itemConfig?.label}
            </div>
          );
        })}
    </div>
  );
}

function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string
) {
  if (typeof payload !== 'object' || payload === null) {
    return undefined;
  }

  const payloadPayload =
    'payload' in payload &&
    typeof payload.payload === 'object' &&
    payload.payload !== null
      ? payload.payload
      : undefined;

  let configLabelKey: string = key;

  if (
    key in payload &&
    typeof payload[key as keyof typeof payload] === 'string'
  ) {
    configLabelKey = payload[key as keyof typeof payload] as string;
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === 'string'
  ) {
    configLabelKey = payloadPayload[
      key as keyof typeof payloadPayload
    ] as string;
  }

  return configLabelKey in config
    ? config[configLabelKey]
    : config[key as keyof typeof config];
}

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  CursorFollowingChartTooltip,
  ChartLegend,
  ChartLegendContent,
  ChartStyle
};
