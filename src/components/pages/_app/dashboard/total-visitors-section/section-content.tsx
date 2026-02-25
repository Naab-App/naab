import { useCallback, useRef } from 'react';
import { ChartLineIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { CardContent } from '@/components/ui/card';
import { ChartContainer } from '@/components/ui/chart';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type { SectionContentHook } from '@/hooks/pages/_app/dashboard/section-content';

interface SectionContentProps {
  sectionContent: SectionContentHook;
}

const PROFIT_GRADIENT_ID = 'profitGradient';
const EXPENSE_GRADIENT_ID = 'expenseGradient';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 }
};

const SPINNER_ANIMATION = {
  initial: { opacity: 0, scale: 0.85 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.85 },
  transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const }
};

interface ChartMouseEvent {
  activePayload?: Array<{
    payload: {
      originalDate?: string;
      isMonthly?: boolean;
      label?: string;
      profit?: number;
      expense?: number;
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
    isRefetching,
    isMobile,
    isRTL,
    period,
    mousePosition,
    isTouchScrolling,
    handleFigureTouchStart,
    handleFigureTouchMove,
    handleFigureTouchEnd,
    cashFlowData,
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
  const expenseValueRef = useRef<HTMLSpanElement>(null);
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
        if (expenseValueRef.current) {
          expenseValueRef.current.textContent =
            currencyFormatter.current.format(firstItem.expense ?? 0);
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
      <CardContent className="flex w-full flex-col items-center justify-center gap-4 p-0">
        <div className="flex h-[200px] md:h-[280px] items-center justify-center">
          <LoadingSpinner color="primary" size="xxs" removePadding />
          <span className="sr-only">{t('common.loading')}</span>
        </div>
      </CardContent>
    );
  }

  if (!cashFlowData?.data || chartData.length === 0) {
    const emptyMessageKey =
      period === 'weekly'
        ? 'dashboard.cashFlow.noDataWeekly'
        : 'dashboard.cashFlow.noDataMonthly';

    return (
      <CardContent className="flex w-full flex-col items-center justify-center gap-4 p-0">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ChartLineIcon className="size-5 md:size-5" weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>{t('dashboard.cashFlow.noDataTitle')}</EmptyTitle>
            <EmptyDescription>{t(emptyMessageKey)}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    );
  }

  return (
    <CardContent className="relative flex w-full flex-col gap-4 p-0 2xl:ps-1 pe-0 2xl:pe-3">
      <figure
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
          className="aspect-auto h-[200px] md:h-[280px] w-[104%] -mx-[21px] md:-mx-[33px]"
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
              <linearGradient
                id={EXPENSE_GRADIENT_ID}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="var(--color-expense)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-expense)"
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
              tickFormatter={(value) => formatCompactCurrency(Number(value))}
              width={isMobile ? 55 : 70}
              orientation={isRTL ? 'right' : 'left'}
              domain={yAxisDomain}
              ticks={yAxisTicks}
            />
            <Area
              dataKey="expense"
              type="monotone"
              stroke="var(--color-expense)"
              strokeWidth={2}
              fill={`url(#${EXPENSE_GRADIENT_ID})`}
              isAnimationActive={false}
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
            <div className="flex w-full items-center gap-2">
              <div
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: 'var(--error)' }}
              />
              <div className="flex flex-1 justify-between items-center leading-normal">
                <span className="text-muted-foreground">
                  {chartConfig.expense.label}
                </span>
                <span
                  ref={expenseValueRef}
                  className="text-foreground font-mono font-medium tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {isRefetching && (
          <motion.div
            key="refetch-overlay"
            className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-sm"
            role="status"
            aria-live="polite"
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
          >
            <motion.div
              initial={SPINNER_ANIMATION.initial}
              animate={SPINNER_ANIMATION.animate}
              exit={SPINNER_ANIMATION.exit}
              transition={SPINNER_ANIMATION.transition}
            >
              <LoadingSpinner color="primary" size="xxs" removePadding />
            </motion.div>
            <span className="sr-only">{t('common.loading')}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </CardContent>
  );
}
