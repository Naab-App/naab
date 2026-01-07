import * as React from 'react';

import { Tooltip, type TooltipProps } from 'recharts';

import { cn } from '@/utils/common';

export type ChartConfig = Record<
  string,
  {
    label: string;
    color: string;
  }
>;

type ChartContainerProps = {
  config: ChartConfig;
  className?: string;
  children?: React.ReactNode;
};

type ChartTooltipContentProps = TooltipProps<number, string> & {
  hideLabel?: boolean;
};

const ChartConfigContext = React.createContext<ChartConfig | null>(null);

const NUMBER_FORMATTER = new Intl.NumberFormat('en');

export function ChartContainer(props: ChartContainerProps) {
  const style: React.CSSProperties & Record<string, string> = {};
  const entries = Object.entries(props.config);
  entries.forEach((entry) => {
    const key = entry[0];
    const value = entry[1];
    style[`--color-${key}` as string] = value.color;
  });

  return (
    <ChartConfigContext.Provider value={props.config}>
      <div
        data-chart
        className={cn('flex items-center justify-center', props.className)}
        style={style}
      >
        {props.children}
      </div>
    </ChartConfigContext.Provider>
  );
}

export function ChartTooltip(props: TooltipProps<number, string>) {
  return <Tooltip {...props} />;
}

export function ChartTooltipContent(props: ChartTooltipContentProps) {
  const config = React.useContext(ChartConfigContext);

  if (!props.active || !props.payload || props.payload.length === 0) {
    return null;
  }

  const payload = props.payload;
  const label = props.label;

  return (
    <div className="rounded-xl border border-border-default bg-background-base px-3 py-2 shadow-xl text-xs">
      {props.hideLabel ? null : (
        <p className="mb-1 text-text-secondary font-medium">{label}</p>
      )}
      <div className="flex flex-col gap-1">
        {payload.map((item) => {
          // For pie charts, use item.name (from nameKey); for others, use dataKey
          const key = (item.name ?? item.dataKey ?? '') as string;
          const meta = config ? config[key] : undefined;
          const itemLabel = meta ? meta.label : key;
          const value =
            typeof item.value === 'number'
              ? item.value
              : Number(item.value ?? 0);

          return (
            <div
              key={key}
              className="flex items-center justify-between gap-2 text-text-primary"
            >
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      (item.color as string) ??
                      meta?.color ??
                      'var(--color-chart-1)'
                  }}
                />
                <span>{itemLabel}</span>
              </div>
              <span className="font-semibold">
                {NUMBER_FORMATTER.format(value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
