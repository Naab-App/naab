import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChartConfig } from '@/components/ui/chart';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDirection } from '@/hooks/common/direction';
import { useSectionContentChartData } from '@/hooks/pages/_app/dashboard/section-content-chart-data';
import { useSectionContentTouchGesture } from '@/hooks/pages/_app/dashboard/section-content-touch-gesture';
import type { TotalVisitorsSectionControls } from '@/hooks/pages/_app/dashboard/total-visitors-section';
import {
  type CashFlowResponse,
  getCashFlowReferenceTimestampMs,
  hooks as dashboardHooks,
  mapConvexCashFlowToResponse
} from '@/lib/convex/data/dashboard';
import { formatCompactCurrency } from '@/utils/common/currency';

export type SectionContentHook = ReturnType<typeof useSectionContent>;

interface SectionContentPropsHook {
  section: TotalVisitorsSectionControls;
}

export function useSectionContent(props: SectionContentPropsHook) {
  const { t, i18n } = useTranslation();
  const direction = useDirection();
  const { isMobile } = useBreakpoint();
  const isRTL = direction === 'rtl';
  const period = props.section.period;
  const touchGesture = useSectionContentTouchGesture();

  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getCashFlowReferenceTimestampMs()
  );

  useEffect(() => {
    const tick = () => {
      const next = getCashFlowReferenceTimestampMs();
      setReferenceTimestamp((previous) =>
        previous === next ? previous : next
      );
    };
    const id = window.setInterval(tick, 60_000);

    return () => window.clearInterval(id);
  }, []);

  const cashFlowQuery = dashboardHooks.useGetDashboardCashFlow({
    period,
    referenceTimestamp
  });
  const mappedCashFlow = useMemo(
    () =>
      cashFlowQuery.data !== undefined
        ? mapConvexCashFlowToResponse(cashFlowQuery.data)
        : undefined,
    [cashFlowQuery.data]
  );
  const previousCashFlowRef = useRef<CashFlowResponse | undefined>(undefined);
  useEffect(() => {
    if (mappedCashFlow) {
      previousCashFlowRef.current = mappedCashFlow;
    }
  }, [mappedCashFlow]);

  const cashFlowData = mappedCashFlow ?? previousCashFlowRef.current;
  const isLoading =
    cashFlowQuery.isPending && previousCashFlowRef.current === undefined;
  const isRefetching =
    cashFlowQuery.isFetching && previousCashFlowRef.current !== undefined;

  const chartConfig: ChartConfig = useMemo(
    () => ({
      profit: {
        label: t('dashboard.cashFlow.metrics.income'),
        color: 'var(--primary)'
      }
    }),
    [t]
  );

  const chartDataState = useSectionContentChartData({
    cashFlowData,
    period,
    language: i18n.language,
    isMobile
  });

  return {
    isLoading,
    isRefetching,
    isMobile,
    isRTL,
    period,
    mousePosition: touchGesture.mousePosition,
    handleFigurePointerDown: touchGesture.handleFigurePointerDown,
    handleFigurePointerMove: touchGesture.handleFigurePointerMove,
    handleFigureTouchStart: touchGesture.handleFigureTouchStart,
    handleFigureTouchMove: touchGesture.handleFigureTouchMove,
    handleFigurePointerEnd: touchGesture.handleFigurePointerEnd,
    handleFigureTouchEnd: touchGesture.handleFigureTouchEnd,
    shouldHandleMouseTooltipMove: touchGesture.shouldHandleMouseTooltipMove,
    cashFlowData,
    chartConfig,
    formatCompactCurrency,
    tooltipDailyDateFormatter: chartDataState.tooltipDailyDateFormatter,
    tooltipMonthlyDateFormatter: chartDataState.tooltipMonthlyDateFormatter,
    chartData: chartDataState.chartData,
    yAxisDomain: chartDataState.yAxisDomain,
    yAxisTicks: chartDataState.yAxisTicks,
    xAxisTicks: chartDataState.xAxisTicks
  };
}
