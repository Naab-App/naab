import { memo, useMemo } from 'react';
import { ClockCounterClockwiseIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';

interface SidebarCatalogTreatmentHistorySectionProps {
  diagram: TeethDiagramHook;
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
}

export const SidebarCatalogTreatmentHistorySection = memo(
  function SidebarCatalogTreatmentHistorySection(
    props: SidebarCatalogTreatmentHistorySectionProps
  ) {
    const diagram = props.diagram;
    const t = props.t;
    const { i18n } = useTranslation();
    const history = diagram.filteredToothHistory;
    const selectedToothNumber = diagram.selectedToothNumber;

    const grouped = useMemo(() => {
      const groups: Record<string, typeof history> = {};
      for (const item of history) {
        const dateKey = item.visitDate
          ? formatDate(i18n.language, new Date(item.visitDate))
          : t('teethDiagram.noDate');
        if (!groups[dateKey]) {
          groups[dateKey] = [];
        }
        groups[dateKey].push(item);
      }

      return groups;
    }, [history, i18n.language, t]);

    return (
      <div className="space-y-3">
        {selectedToothNumber && (
          <div className="flex items-center gap-2">
            <Badge variant="default">#{selectedToothNumber}</Badge>
            <span className="text-xs text-primary flex-1">
              {t('teethDiagram.filteringByTooth')}
            </span>
            <IconButton
              variant="ghost"
              size="equal"
              className="size-6"
              onClick={() => diagram.selectTooth(selectedToothNumber)}
              icon={<XIcon className="size-3.5" weight="bold" />}
              tooltip={t('common.clearFilter')}
            />
          </div>
        )}
        {history.length === 0 ? (
          <div className="flex items-center justify-center py-6">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ClockCounterClockwiseIcon
                    className="size-5"
                    weight="duotone"
                  />
                </EmptyMedia>
                <EmptyTitle>{t('teethDiagram.noHistory')}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          Object.entries(grouped).map(([dateKey, items]) => (
            <div key={dateKey}>
              <span className="text-xs font-semibold text-text-tertiary">
                {dateKey}
              </span>
              <div className="mt-1.5 space-y-0.5">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-background-surface/50 transition-colors duration-100"
                  >
                    <span
                      className="size-2.5 rounded-full shrink-0 ring-1 ring-black/5"
                      style={{ backgroundColor: item.treatmentColor }}
                    />
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0 font-mono shrink-0"
                    >
                      #{item.toothNumber}
                    </Badge>
                    <TruncateText className="text-sm text-text-secondary flex-1">
                      {item.treatmentName}
                    </TruncateText>
                    <span className="text-xs text-text-tertiary tabular-nums shrink-0">
                      {formatCurrency(item.effectivePrice)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    );
  }
);
