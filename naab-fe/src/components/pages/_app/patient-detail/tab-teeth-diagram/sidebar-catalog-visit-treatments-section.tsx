import { memo, useMemo } from 'react';
import { ListBulletsIcon, TrashIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { SidebarCatalogInlinePrice } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-catalog-inline-price';
import { Badge } from '@/components/ui/badge';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { Separator } from '@/components/ui/separator';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { formatCurrency } from '@/utils/common/currency';

function toothTreatmentRecencyMs(value?: string | null): number {
  if (!value) return 0;

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : 0;
}

function compareToothTreatmentsNewestFirst(
  a: { createdAt: string; updatedAt: string },
  b: { createdAt: string; updatedAt: string }
): number {
  const createdDiff =
    toothTreatmentRecencyMs(b.createdAt) - toothTreatmentRecencyMs(a.createdAt);
  if (createdDiff !== 0) return createdDiff;

  return (
    toothTreatmentRecencyMs(b.updatedAt) - toothTreatmentRecencyMs(a.updatedAt)
  );
}

interface SidebarCatalogVisitTreatmentsSectionProps {
  diagram: TeethDiagramHook;
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
}

export const SidebarCatalogVisitTreatmentsSection = memo(
  function SidebarCatalogVisitTreatmentsSection(
    props: SidebarCatalogVisitTreatmentsSectionProps
  ) {
    const visit = props.diagram.selectedVisit;
    const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

    const sortedToothTreatments = useMemo(() => {
      if (!visit) return [];

      return [...visit.toothTreatments].sort(compareToothTreatmentsNewestFirst);
    }, [visit]);

    if (!visit) return null;

    return (
      <div className="space-y-2">
        {sortedToothTreatments.length === 0 ? (
          <div className="flex items-center justify-center py-6">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ListBulletsIcon className="size-5" weight="duotone" />
                </EmptyMedia>
                <EmptyTitle>
                  {props.t(
                    useVisits
                      ? 'teethDiagram.noTreatmentsInVisit'
                      : 'teethDiagram.noTreatmentsInInvoice',
                    useVisits
                      ? 'No treatments in this visit'
                      : 'No treatments in this invoice'
                  )}
                </EmptyTitle>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          sortedToothTreatments.map((toothTreatment) => (
            <div
              key={toothTreatment.id}
              className="group flex items-center gap-2.5 rounded-lg border border-border-default/50 px-3 py-2 bg-background-default hover:border-border-default transition-colors duration-100"
            >
              <span
                className="size-3 rounded-full shrink-0 ring-1 ring-black/5"
                style={{ backgroundColor: toothTreatment.treatmentColor }}
              />
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0 font-mono shrink-0"
              >
                #{toothTreatment.toothNumber}
              </Badge>
              <TruncateText className="text-sm text-text-secondary flex-1">
                {toothTreatment.treatmentName}
              </TruncateText>
              <SidebarCatalogInlinePrice
                price={toothTreatment.effectivePrice}
                onPriceChange={(newPrice) =>
                  props.diagram.updateToothTreatmentPrice(
                    visit.id,
                    toothTreatment.id,
                    newPrice
                  )
                }
              />
              <IconButton
                variant="ghost"
                size="equal"
                className="size-6 opacity-0 group-hover:opacity-100 transition-opacity duration-100"
                onClick={() =>
                  props.diagram.removeToothTreatment(
                    visit.id,
                    toothTreatment.id
                  )
                }
                icon={<TrashIcon className="size-3.5 text-error" />}
                tooltip={props.t('common.remove')}
              />
            </div>
          ))
        )}
        {sortedToothTreatments.length > 0 && (
          <>
            <Separator />
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase text-text-tertiary tracking-wider">
                {props.t('teethDiagram.total')}
              </span>
              <span className="text-sm font-semibold text-text-primary tabular-nums">
                {formatCurrency(visit.totalPrice)}
              </span>
            </div>
          </>
        )}
      </div>
    );
  }
);
