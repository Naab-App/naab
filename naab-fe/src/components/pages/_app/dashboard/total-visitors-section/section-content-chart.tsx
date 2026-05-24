import { AnimatePresence, motion } from 'motion/react';
import { Area, AreaChart, XAxis, YAxis } from 'recharts';
import {
  CASH_FLOW_CHART_MARGIN_BOTTOM,
  CASH_FLOW_CHART_MARGIN_TOP,
  CASH_FLOW_X_AXIS_HEIGHT,
  getCashFlowAxisGapClass,
  getCashFlowAxisLabelPositionClass,
  getCashFlowAxisLayoutDirection,
  getCashFlowAxisRailDirection,
  getCashFlowAxisRailFlexDirection,
  getCashFlowGuideLineClassName,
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
import { useSectionContentChart } from '@/hooks/pages/_app/dashboard/section-content-chart';
import { cn } from '@/utils/common/cn';

interface SectionContentChartProps {
  sectionContent: SectionContentHook;
}

interface ChartFetchOverlayProps {
  visible: boolean;
  overlayClassName: string;
  spinnerInitialScale: number;
}

const PROFIT_GRADIENT_ID = 'profitGradient';
const CHART_AXIS_RAIL_HEIGHT_CLASSNAME = 'h-[200px] md:h-[280px]';
const OVERLAY_FADE = { duration: 0.2 } as const;
const X_AXIS_STROKE = getCashFlowXAxisStroke();
const REFETCH_SPINNER_TRANSITION = {
  duration: 0.2,
  ease: [0.16, 1, 0.3, 1] as const
};

function ChartFetchOverlay(props: ChartFetchOverlayProps) {
  return (
    <AnimatePresence>
      {props.visible ? (
        <motion.div
          key="chart-fetch-overlay"
          className={props.overlayClassName}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={OVERLAY_FADE}
        >
          <motion.div
            initial={{ opacity: 0, scale: props.spinnerInitialScale }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: props.spinnerInitialScale }}
            transition={REFETCH_SPINNER_TRANSITION}
          >
            <LoadingChartLine className="size-24 max-h-none" />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function SectionContentChart(props: SectionContentChartProps) {
  const sc = props.sectionContent;
  const chart = useSectionContentChart(props);

  return (
    <CardContent className="relative flex w-full min-w-0 flex-col gap-4 overflow-x-visible p-0 -ms-8 !w-[calc(100%+22px)] max-md:-ms-6 max-md:!w-[calc(100%+16px)]">
      <figure
        className="m-0 min-w-0 shrink-0 touch-pan-y overflow-x-visible"
        onPointerDown={chart.onFigurePointerDown}
        onPointerMove={chart.onFigurePointerMove}
        onPointerLeave={chart.onFigurePointerLeave}
        onTouchStartCapture={chart.onFigureTouchStart}
        onTouchMoveCapture={chart.onFigureTouchMove}
        onPointerUp={chart.onFigurePointerUp}
        onPointerCancel={chart.onFigurePointerUp}
        onTouchEndCapture={chart.onFigureTouchEnd}
        onTouchCancelCapture={chart.onFigureTouchEnd}
      >
        <div
          dir={getCashFlowAxisLayoutDirection()}
          className={cn(
            'flex w-full min-w-0 items-stretch overflow-visible',
            getCashFlowAxisGapClass(),
            getCashFlowAxisRailFlexDirection(sc.isRTL)
          )}
        >
          <div
            dir={getCashFlowAxisRailDirection(sc.isRTL)}
            className={cn(
              'pointer-events-none relative shrink-0 text-text-tertiary',
              sc.isMobile ? 'w-11' : 'w-14',
              CHART_AXIS_RAIL_HEIGHT_CLASSNAME
            )}
          >
            {chart.yAxisLabels.map((item) => (
              <span
                key={item.value}
                className={cn(
                  'absolute block',
                  getCashFlowAxisLabelPositionClass(),
                  sc.isMobile ? 'text-[9px]' : 'text-[11px]'
                )}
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
            <div
              ref={chart.chartTouchAreaRef}
              className={TOTAL_VISITORS_CHART_OUTER_CLASSNAME}
              onPointerLeave={chart.onFigurePointerLeave}
            >
              <div className="pointer-events-none absolute inset-0">
                {chart.yAxisLabels.map((item) => (
                  <div
                    key={`guide-line-${item.value}`}
                    className={cn(
                      'absolute inset-x-0',
                      getCashFlowGuideLineClassName()
                    )}
                    style={{
                      top: `${item.topPercent}%`,
                      transform: 'translateY(-50%)'
                    }}
                  />
                ))}
              </div>
              <ChartContainer
                config={sc.chartConfig}
                className={TOTAL_VISITORS_CHART_CLASSNAME}
                dir="ltr"
                edgeBleed={false}
                fixedHeight={chart.chartFixedHeightPx}
              >
                <AreaChart
                  data={sc.chartData}
                  margin={{
                    left: 0,
                    right: 0,
                    top: CASH_FLOW_CHART_MARGIN_TOP,
                    bottom: CASH_FLOW_CHART_MARGIN_BOTTOM
                  }}
                  onMouseDown={chart.handleChartMouseMove}
                  onMouseMove={chart.handleChartMouseMove}
                  onMouseLeave={chart.hideTooltip}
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
                    padding={chart.xAxisPadding}
                    tickLine={X_AXIS_STROKE}
                    axisLine={X_AXIS_STROKE}
                    tickMargin={4}
                    tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }}
                    tickFormatter={chart.formatXAxisTick}
                    reversed={chart.isXAxisReversed}
                    ticks={
                      sc.xAxisTicks.length > 0 && sc.chartData.length > 0
                        ? sc.xAxisTicks
                        : undefined
                    }
                  />
                  <YAxis
                    tick={false}
                    tickLine={false}
                    axisLine={false}
                    width={0}
                    orientation={sc.isRTL ? 'right' : 'left'}
                    domain={sc.yAxisDomain}
                    ticks={sc.yAxisTicks}
                  />
                  <Area
                    dataKey="profit"
                    type="monotone"
                    stroke="var(--color-profit)"
                    strokeWidth={2}
                    fill={`url(#${PROFIT_GRADIENT_ID})`}
                    activeDot={chart.isActiveDotVisible}
                    isAnimationActive={false}
                    hide={sc.isLoading}
                  />
                </AreaChart>
              </ChartContainer>
              <ChartFetchOverlay
                visible={sc.isLoading}
                overlayClassName="absolute inset-0 z-10 flex items-center justify-center bg-background/45 backdrop-blur-[2px]"
                spinnerInitialScale={0.96}
              />
              <ChartFetchOverlay
                visible={sc.isRefetching && !sc.isLoading}
                overlayClassName="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-sm"
                spinnerInitialScale={0.85}
              />
            </div>
          </div>
        </div>
      </figure>
      <div
        ref={chart.tooltipRef}
        className="pointer-events-none fixed z-50 rounded-md bg-background-surface px-2.5 py-1.5 text-xs shadow-md border border-border min-w-32"
        style={{ opacity: 0, transition: 'opacity 50ms ease-out' }}
      >
        <div className="grid items-start gap-1.5">
          <div ref={chart.labelRef} className="font-medium" />
          <div className="flex w-full items-center gap-2">
            <div
              className="h-2.5 w-2.5 shrink-0 rounded-xs"
              style={{ backgroundColor: 'var(--primary)' }}
            />
            <div className="flex flex-1 items-center justify-between leading-normal">
              <span className="text-muted-foreground">
                {sc.chartConfig.profit.label}
              </span>
              <span
                ref={chart.profitValueRef}
                className="text-foreground font-mono font-medium tabular-nums"
              />
            </div>
          </div>
        </div>
      </div>
    </CardContent>
  );
}
