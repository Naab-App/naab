import { useCallback, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, XAxis, YAxis } from 'recharts';
import {
  CASH_FLOW_CHART_MARGIN_BOTTOM,
  CASH_FLOW_CHART_MARGIN_TOP,
  CASH_FLOW_X_AXIS_HEIGHT,
  buildCashFlowYAxisLabels,
  getCashFlowAxisGapClass,
  getCashFlowAxisLabelPositionClass,
  getCashFlowAxisLayoutDirection,
  getCashFlowAxisRailDirection,
  getCashFlowAxisRailFlexDirection,
  getCashFlowGuideLineClassName,
  getCashFlowXAxisPadding,
  getCashFlowXAxisStroke
} from '@/components/pages/_app/dashboard/total-visitors-section/chart-axis';
import {
  LoadingChartLine,
  TOTAL_VISITORS_CHART_CLASSNAME,
  TOTAL_VISITORS_CHART_OUTER_CLASSNAME
} from '@/components/pages/_app/dashboard/total-visitors-section/loading-chart-line';
import { CardContent } from '@/components/ui/card';
import { ChartContainer } from '@/components/ui/chart';
import type { SectionContentHook } from '@/hooks/pages/_app/dashboard/section-content';
import { formatCurrency } from '@/utils/common/currency';

interface SectionContentChartProps {
  sectionContent: SectionContentHook;
}

const PROFIT_GRADIENT_ID = 'profitGradient';
const CHART_AXIS_RAIL_HEIGHT_CLASSNAME = 'h-[200px] md:h-[280px]';
const OVERLAY_FADE = { duration: 0.2 } as const;

const REFETCH_SPINNER_TRANSITION = {
  duration: 0.2,
  ease: [0.16, 1, 0.3, 1] as const
};

interface ChartMouseEvent {
  activePayload?: Array<{
    payload: {
      originalDate?: string;
      isMonthly?: boolean;
      label?: string;
      profit?: number;
    };
    value: number;
    name: string;
  }>;
}

export function SectionContentChart(props: SectionContentChartProps) {
  const { t } = useTranslation();
  const sc = props.sectionContent;
  const {
    isLoading,
    isRefetching,
    isMobile,
    isRTL,
    mousePosition,
    isTouchScrolling,
    handleFigurePointerDown,
    handleFigurePointerMove,
    handleFigurePointerEnd,
    chartConfig,
    formatCompactCurrency,
    tooltipDailyDateFormatter,
    tooltipMonthlyDateFormatter,
    chartData,
    yAxisDomain,
    yAxisTicks,
    xAxisTicks
  } = sc;

  const chartFixedHeightPx = isMobile ? 200 : 280;

  const tooltipRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const profitValueRef = useRef<HTMLSpanElement>(null);
  const rafIdRef = useRef(0);

  const handleChartMouseMove = useCallback(
    (event: ChartMouseEvent) => {
      const payload = event?.activePayload;
      if (!payload?.length || isTouchScrolling) {
        if (tooltipRef.current) tooltipRef.current.style.opacity = '0';

        return;
      }

      const firstItem = payload[0]?.payload;
      if (!firstItem) return;

      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(() => {
        const el = tooltipRef.current;
        if (!el) return;

        if (labelRef.current) {
          let formattedLabel = firstItem.label ?? '';
          if (firstItem.originalDate) {
            const date = new Date(`${firstItem.originalDate}T00:00:00`);
            const formatter = firstItem.isMonthly
              ? tooltipMonthlyDateFormatter
              : tooltipDailyDateFormatter;
            formattedLabel = formatter.format(date);
          }
          labelRef.current.textContent = formattedLabel;
        }

        if (profitValueRef.current) {
          profitValueRef.current.textContent = formatCurrency(
            firstItem.profit ?? 0
          );
        }

        const { x, y } = mousePosition.current;
        el.style.left = `${x}px`;
        el.style.top = `${y - 72}px`;
        el.style.transform = 'translateX(-50%)';
        el.style.opacity = '1';
      });
    },
    [
      formatCurrency,
      isTouchScrolling,
      mousePosition,
      tooltipDailyDateFormatter,
      tooltipMonthlyDateFormatter
    ]
  );

  const handleChartMouseLeave = useCallback(() => {
    cancelAnimationFrame(rafIdRef.current);
    if (tooltipRef.current) tooltipRef.current.style.opacity = '0';
  }, []);

  const formatXAxisTick = useCallback(
    (value: string) => {
      const row = chartData.find((d) => d.originalDate === value);

      return row?.label ?? '';
    },
    [chartData]
  );

  const formatYAxisTick = useCallback(
    (value: number | string) => formatCompactCurrency(Number(value)),
    [formatCompactCurrency]
  );

  const yAxisLabels = useMemo(() => {
    return buildCashFlowYAxisLabels(
      yAxisDomain,
      yAxisTicks,
      chartFixedHeightPx
    ).map((item) => ({
      ...item,
      label: formatYAxisTick(item.value)
    }));
  }, [chartFixedHeightPx, formatYAxisTick, yAxisDomain, yAxisTicks]);

  const xAxisPadding = useMemo(
    () => getCashFlowXAxisPadding(isMobile),
    [isMobile]
  );
  const xAxisStroke = useMemo(() => getCashFlowXAxisStroke(), []);

  return (
    <CardContent className="relative flex w-full min-w-0 flex-col gap-4 overflow-x-visible p-0 -ms-8 !w-[calc(100%+22px)] max-md:-ms-6 max-md:!w-[calc(100%+16px)]">
      <figure
        className="m-0 min-w-0 shrink-0 touch-pan-y overflow-x-visible"
        aria-busy={isLoading}
        aria-label={t('dashboard.cashFlow.title')}
        onPointerDown={handleFigurePointerDown}
        onPointerMove={handleFigurePointerMove}
        onPointerUp={handleFigurePointerEnd}
        onPointerCancel={handleFigurePointerEnd}
      >
        <div
          dir={getCashFlowAxisLayoutDirection()}
          className={`flex w-full min-w-0 items-stretch overflow-visible ${getCashFlowAxisGapClass()} ${getCashFlowAxisRailFlexDirection(
            isRTL
          )}`}
        >
          <div
            dir={getCashFlowAxisRailDirection(isRTL)}
            className={`pointer-events-none relative shrink-0 text-text-tertiary ${
              isMobile ? 'w-11' : 'w-14'
            } ${CHART_AXIS_RAIL_HEIGHT_CLASSNAME}`}
            aria-hidden={true}
          >
            {yAxisLabels.map((item) => (
              <span
                key={item.value}
                className={`absolute block ${getCashFlowAxisLabelPositionClass()} ${
                  isMobile ? 'text-[9px]' : 'text-[11px]'
                }`}
                style={{
                  top: `${item.topPercent}%`,
                  transform: 'translateY(-50%)'
                }}
              >
                {item.label}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className={TOTAL_VISITORS_CHART_OUTER_CLASSNAME}>
              <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[22px]">
                {yAxisLabels.map((item) => (
                  <div
                    key={`guide-line-${item.value}`}
                    className={`absolute inset-x-0 ${getCashFlowGuideLineClassName()}`}
                    style={{
                      top: `${item.topPercent}%`,
                      transform: 'translateY(-50%)'
                    }}
                  />
                ))}
              </div>
              <ChartContainer
                config={chartConfig}
                className={TOTAL_VISITORS_CHART_CLASSNAME}
                dir="ltr"
                edgeBleed={false}
                fixedHeight={chartFixedHeightPx}
              >
                <AreaChart
                  accessibilityLayer
                  data={chartData}
                  margin={{
                    left: 0,
                    right: 0,
                    top: CASH_FLOW_CHART_MARGIN_TOP,
                    bottom: CASH_FLOW_CHART_MARGIN_BOTTOM
                  }}
                  onClick={() => {}}
                  onMouseMove={handleChartMouseMove}
                  onMouseLeave={handleChartMouseLeave}
                >
                  <defs>
                    <linearGradient
                      id={PROFIT_GRADIENT_ID}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-profit)"
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-profit)"
                        stopOpacity={0.1}
                      />
                    </linearGradient>
                  </defs>
                  <XAxis
                    type="category"
                    dataKey="originalDate"
                    height={CASH_FLOW_X_AXIS_HEIGHT}
                    interval={0}
                    minTickGap={0}
                    padding={xAxisPadding}
                    tickLine={xAxisStroke}
                    axisLine={xAxisStroke}
                    tickMargin={4}
                    tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }}
                    tickFormatter={formatXAxisTick}
                    reversed={isRTL}
                    ticks={
                      xAxisTicks.length > 0 && chartData.length > 0
                        ? xAxisTicks
                        : undefined
                    }
                  />
                  <YAxis
                    tick={false}
                    tickLine={false}
                    axisLine={false}
                    width={0}
                    orientation={isRTL ? 'right' : 'left'}
                    domain={yAxisDomain}
                    ticks={yAxisTicks}
                  />
                  <Area
                    dataKey="profit"
                    type="monotone"
                    stroke="var(--color-profit)"
                    strokeWidth={2}
                    fill={`url(#${PROFIT_GRADIENT_ID})`}
                    isAnimationActive={false}
                    hide={isLoading}
                  />
                </AreaChart>
              </ChartContainer>
              <AnimatePresence>
                {isLoading ? (
                  <motion.div
                    key="loading-overlay"
                    className="absolute inset-0 z-10 flex items-center justify-center bg-background/45 backdrop-blur-[2px]"
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={OVERLAY_FADE}
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={REFETCH_SPINNER_TRANSITION}
                    >
                      <div className="rounded-xl border border-border/50 bg-background/95 px-4 py-3 shadow-sm">
                        <LoadingChartLine />
                        <span className="sr-only">{t('common.loading')}</span>
                      </div>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
              <AnimatePresence>
                {isRefetching && !isLoading ? (
                  <motion.div
                    key="refetch-overlay"
                    className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-sm"
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={OVERLAY_FADE}
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={REFETCH_SPINNER_TRANSITION}
                    >
                      <LoadingChartLine className="size-24 max-h-none" />
                      <span className="sr-only">{t('common.loading')}</span>
                    </motion.div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </figure>
      <div
        ref={tooltipRef}
        className="pointer-events-none fixed z-50 rounded-md bg-background-surface px-2.5 py-1.5 text-xs shadow-md border border-border min-w-32"
        style={{ opacity: 0, transition: 'opacity 50ms ease-out' }}
      >
        <div className="grid items-start gap-1.5">
          <div ref={labelRef} className="font-medium" />
          <div className="grid gap-1.5">
            <div className="flex w-full items-center gap-2">
              <div
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: 'var(--primary)' }}
              />
              <div className="flex flex-1 justify-between items-center leading-normal">
                <span className="text-muted-foreground">
                  {chartConfig.profit.label}
                </span>
                <span
                  ref={profitValueRef}
                  className="text-foreground font-mono font-medium tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  );
}
