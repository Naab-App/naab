import { useCallback, useId, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { CardContent } from '@/components/ui/card';
import { ChartContainer } from '@/components/ui/chart';
import type { SectionContentHook } from '@/hooks/pages/_app/dashboard/section-content';

const LINE_HIGH =
  'M 15 75 L 25 55 L 35 65 L 45 45 L 55 70 L 62 40 L 72 30 L 82 45 L 92 15';
const LINE_LOW =
  'M 15 82 L 25 78 L 35 80 L 45 76 L 55 81 L 62 75 L 72 73 L 82 77 L 92 70';
const AREA_CLOSE = ' L 92 85 L 15 85 Z';

function LoadingChartLine() {
  const id = useId();
  const lineGradientId = `${id}-line`;
  const areaGradientId = `${id}-area`;

  return (
    <svg viewBox="0 0 100 100" className="size-24 md:size-24">
      <defs>
        <linearGradient id={lineGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={areaGradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <motion.path
        fill={`url(#${areaGradientId})`}
        initial={{ d: `${LINE_HIGH}${AREA_CLOSE}`, opacity: 0.6 }}
        animate={{
          d: [`${LINE_HIGH}${AREA_CLOSE}`, `${LINE_LOW}${AREA_CLOSE}`],
          opacity: [0.6, 0.3]
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut'
        }}
      />
      <motion.path
        fill="none"
        stroke={`url(#${lineGradientId})`}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ d: LINE_HIGH, opacity: 0.6 }}
        animate={{ d: [LINE_HIGH, LINE_LOW], opacity: [0.6, 0.3] }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeInOut'
        }}
      />
    </svg>
  );
}

interface SectionContentProps {
  sectionContent: SectionContentHook;
}

const PROFIT_GRADIENT_ID = 'profitGradient';

const FADE_TRANSITION = { duration: 0.2, ease: 'easeInOut' } as const;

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

export function SectionContent(props: SectionContentProps) {
  const { t } = useTranslation();
  const sc = props.sectionContent;
  const {
    isLoading,
    isMobile,
    isRTL,
    mousePosition,
    isTouchScrolling,
    handleFigureTouchStart,
    handleFigureTouchMove,
    handleFigureTouchEnd,
    chartConfig,
    currencyFormat,
    formatCompactCurrency,
    tooltipDailyDateFormatter,
    tooltipMonthlyDateFormatter,
    chartData,
    yAxisDomain,
    yAxisTicks
  } = sc;

  const tooltipRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const profitValueRef = useRef<HTMLSpanElement>(null);
  const rafIdRef = useRef(0);

  const currencyFormatter = useRef(new Intl.NumberFormat('en', currencyFormat));
  currencyFormatter.current = new Intl.NumberFormat('en', currencyFormat);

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
          profitValueRef.current.textContent = currencyFormatter.current.format(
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

  if (isLoading) {
    return (
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key="loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={FADE_TRANSITION}
        >
          <CardContent className="flex w-full flex-col items-center justify-center p-0">
            <div className="flex h-[200px] md:h-[280px] items-center justify-center">
              <LoadingChartLine />
            </div>
          </CardContent>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key="chart"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={FADE_TRANSITION}
      >
        <CardContent className="relative flex w-full min-w-0 flex-col gap-4 overflow-x-hidden p-0 2xl:ps-1 pe-0 2xl:pe-3">
          <figure
            className="min-w-0 overflow-x-hidden"
            aria-label={t('dashboard.cashFlow.title')}
            onMouseMove={(e) => {
              mousePosition.current = { x: e.clientX, y: e.clientY };
            }}
            onTouchStart={handleFigureTouchStart}
            onTouchMove={handleFigureTouchMove}
            onTouchEnd={handleFigureTouchEnd}
            onTouchCancel={handleFigureTouchEnd}
          >
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[200px] md:h-[280px] w-full min-w-0"
              dir="ltr"
            >
              <AreaChart
                accessibilityLayer
                data={chartData}
                margin={{ left: 8, right: 8, top: 12, bottom: 0 }}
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
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }}
                  interval="preserveStartEnd"
                  reversed={isRTL}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={isMobile ? 4 : 8}
                  tick={{
                    fontSize: isMobile ? 9 : 11,
                    fill: 'var(--text-tertiary)'
                  }}
                  tickFormatter={(value) =>
                    formatCompactCurrency(Number(value))
                  }
                  width={isMobile ? 55 : 70}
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
                />
              </AreaChart>
            </ChartContainer>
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
      </motion.div>
    </AnimatePresence>
  );
}
