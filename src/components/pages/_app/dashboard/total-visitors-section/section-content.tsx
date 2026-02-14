import { ChartLineIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { TooltipProps } from 'recharts';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { CardContent } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  CursorFollowingChartTooltip
} from '@/components/ui/chart';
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
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) {
            mousePosition.current = { x: touch.clientX, y: touch.clientY };
          }
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) {
            mousePosition.current = { x: touch.clientX, y: touch.clientY };
          }
        }}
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
            <ChartTooltip
              cursor={false}
              content={(tooltipProps) => (
                <CursorFollowingChartTooltip
                  active={tooltipProps.active}
                  payload={
                    tooltipProps.payload as TooltipProps<
                      number,
                      string
                    >['payload']
                  }
                  label={tooltipProps.label as string}
                  coordinate={mousePosition.current}
                  config={chartConfig}
                  indicator="dot"
                  numberFormat={currencyFormat}
                  labelFormatter={(_, payload) => {
                    const originalDate = payload?.[0]?.payload?.originalDate;
                    const isMonthly = payload?.[0]?.payload?.isMonthly;
                    if (originalDate) {
                      const date = new Date(`${originalDate}T00:00:00`);
                      const formatter = isMonthly
                        ? tooltipMonthlyDateFormatter
                        : tooltipDailyDateFormatter;

                      return formatter.format(date);
                    }

                    return payload?.[0]?.payload?.label ?? '';
                  }}
                />
              )}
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
