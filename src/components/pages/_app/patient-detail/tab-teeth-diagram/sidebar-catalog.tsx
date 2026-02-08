import { useMemo, useState } from 'react';

import {
  ClockCounterClockwiseIcon,
  CurrencyDollarIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  TrashIcon,
  XIcon,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn, formatCurrency } from '@/utils/common';

interface SidebarCatalogProps {
  diagram: TeethDiagramHook;
}

function CatalogCard(props: {
  treatment: { id: string; name: string; color: string; code?: string | null; price?: number };
  overriddenPrice: number | undefined;
  onClickCard: () => void;
}) {
  const { treatment, overriddenPrice } = props;
  const displayPrice = overriddenPrice ?? treatment.price ?? 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onClickCard}
      className={cn(
        'group flex items-center gap-2.5 rounded-lg border px-2.5 py-2 cursor-pointer',
        'border-border-default/60 bg-background-default hover:border-border-default transition-all duration-100'
      )}
    >
      <span
        className="size-3 rounded-full shrink-0 ring-1 ring-black/5"
        style={{ backgroundColor: treatment.color }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-text-primary truncate">{treatment.name}</p>
        {treatment.code && (
          <p className="text-[10px] text-text-tertiary truncate">{treatment.code}</p>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {overriddenPrice !== undefined && (
          <PencilSimpleIcon className="size-3 text-primary" />
        )}
        <span className="text-xs font-medium text-text-secondary tabular-nums">
          {formatCurrency(displayPrice)}
        </span>
      </div>
    </div>
  );
}

function VisitTreatmentsSection(props: {
  diagram: TeethDiagramHook;
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
}) {
  const { diagram, t } = props;
  const visit = diagram.selectedVisit;

  if (!visit) return null;

  return (
    <div className="space-y-1.5">
      {visit.toothTreatments.length === 0 ? (
        <p className="text-xs text-text-tertiary py-2 text-center">
          {t('teethDiagram.noTreatmentsInVisit', 'No treatments in this visit')}
        </p>
      ) : (
        visit.toothTreatments.map((tt) => (
          <div
            key={tt.id}
            className="group flex items-center gap-2 rounded-lg border border-border-default/40 px-2.5 py-1.5 bg-background-default"
          >
            <span
              className="size-2.5 rounded-full shrink-0"
              style={{ backgroundColor: tt.treatmentColor }}
            />
            <span className="font-mono text-[10px] text-text-tertiary">#{tt.toothNumber}</span>
            <span className="text-xs text-text-secondary truncate flex-1">{tt.treatmentName}</span>
            <InlinePrice
              price={tt.effectivePrice}
              onPriceChange={(newPrice) =>
                diagram.updateToothTreatmentPrice(visit.id, tt.id, newPrice)
              }
            />
            <button
              type="button"
              onClick={() => diagram.removeToothTreatment(visit.id, tt.id)}
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-text-tertiary hover:text-error transition-all duration-100"
            >
              <TrashIcon className="size-3" />
            </button>
          </div>
        ))
      )}
      {visit.toothTreatments.length > 0 && (
        <div className="flex items-center justify-between pt-1.5 border-t border-border-default/40">
          <span className="text-[10px] font-medium uppercase text-text-tertiary tracking-wider">
            {t('teethDiagram.total', 'Total')}
          </span>
          <span className="text-sm font-semibold text-text-primary tabular-nums">
            {formatCurrency(visit.totalPrice)}
          </span>
        </div>
      )}
    </div>
  );
}

function InlinePrice(props: { price: number; onPriceChange: (price: number | null) => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(props.price));

  if (isEditing) {
    return (
      <input
        type="number"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={() => {
          const parsed = Number(editValue);
          if (!Number.isNaN(parsed) && parsed >= 0) {
            props.onPriceChange(parsed);
          }
          setIsEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            (e.target as HTMLInputElement).blur();
          }
          if (e.key === 'Escape') {
            setEditValue(String(props.price));
            setIsEditing(false);
          }
        }}
        className="w-16 text-xs text-end bg-transparent border-b border-primary/40 focus:border-primary outline-none tabular-nums py-0 px-0.5"
        autoFocus
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setEditValue(String(props.price));
        setIsEditing(true);
      }}
      className="text-xs text-text-secondary tabular-nums hover:text-primary transition-colors"
    >
      {formatCurrency(props.price)}
    </button>
  );
}

function TreatmentHistorySection(props: {
  diagram: TeethDiagramHook;
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
}) {
  const { diagram, t } = props;
  const history = diagram.filteredToothHistory;

  const grouped = useMemo(() => {
    const groups: Record<string, typeof history> = {};
    for (const item of history) {
      const dateKey = item.visitDate
        ? new Date(item.visitDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
        : t('teethDiagram.noDate', 'No date');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(item);
    }
    return groups;
  }, [history, t]);

  return (
    <div className="space-y-2">
      {diagram.selectedToothNumber && (
        <div className="flex items-center gap-1.5 text-xs text-primary">
          <span>
            {t('teethDiagram.filteringByTooth', 'Filtering by tooth')} #{diagram.selectedToothNumber}
          </span>
          <button
            type="button"
            onClick={() => diagram.selectTooth(diagram.selectedToothNumber!)}
            className="p-0.5 rounded hover:bg-primary/10 transition-colors"
          >
            <XIcon className="size-3" />
          </button>
        </div>
      )}
      {history.length === 0 ? (
        <p className="text-xs text-text-tertiary py-2 text-center">
          {t('teethDiagram.noHistory', 'No treatment history')}
        </p>
      ) : (
        Object.entries(grouped).map(([dateKey, items]) => (
          <div key={dateKey}>
            <span className="text-[10px] font-medium text-text-tertiary">{dateKey}</span>
            <div className="mt-1 space-y-1">
              {items.map((h) => (
                <div key={h.id} className="flex items-center gap-2 text-xs">
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: h.treatmentColor }}
                  />
                  <span className="font-mono text-text-tertiary">#{h.toothNumber}</span>
                  <span className="text-text-secondary truncate flex-1">{h.treatmentName}</span>
                  <span className="text-text-tertiary tabular-nums shrink-0">
                    {formatCurrency(h.effectivePrice)}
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

export function SidebarCatalog(props: SidebarCatalogProps) {
  const { diagram } = props;
  const { t } = useTranslation();

  const defaultOpenSections = useMemo(() => {
    const sections: string[] = ['catalog'];
    if (diagram.selectedVisit) {
      sections.push('visit-treatments');
    }
    return sections;
  }, [diagram.selectedVisit]);

  return (
    <div className="flex flex-col w-90 shrink-0 bg-background-base">
      <div className="flex items-center justify-between px-3 py-3 border-b border-border-default/60">
        <h3 className="text-sm font-semibold text-text-primary">
          {t('teethDiagram.treatmentCatalog', 'Treatment Catalog')}
          <span className="text-text-tertiary ms-1.5 text-[10px] tabular-nums">
            ({diagram.treatmentsCatalog.length})
          </span>
        </h3>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-3 py-2">
          <Accordion defaultValue={defaultOpenSections} multiple>
            {diagram.selectedVisit && (
              <AccordionItem value="visit-treatments">
                <AccordionTrigger className="py-2.5">
                  <div className="flex items-center gap-2">
                    <ListBulletsIcon className="size-4 text-text-tertiary" weight="bold" />
                    <span className="text-xs font-semibold">
                      {t('teethDiagram.visitTreatments', 'Visit Treatments')}
                    </span>
                    <span className="text-[10px] text-text-tertiary tabular-nums">
                      ({diagram.selectedVisit.toothTreatments.length})
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionPanel className="pb-2">
                  <VisitTreatmentsSection diagram={diagram} t={t} />
                </AccordionPanel>
              </AccordionItem>
            )}
            <AccordionItem value="catalog">
              <AccordionTrigger className="py-2.5">
                <div className="flex items-center gap-2">
                  <CurrencyDollarIcon className="size-4 text-text-tertiary" weight="bold" />
                  <span className="text-xs font-semibold">
                    {t('teethDiagram.treatments', 'Treatments')}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionPanel className="pb-2">
                <div className="space-y-2">
                  <div className="relative">
                    <MagnifyingGlassIcon className="size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
                    <Input
                      value={diagram.catalogSearch}
                      onChange={(e) => diagram.setCatalogSearch(e.target.value)}
                      placeholder={t('teethDiagram.searchTreatments', 'Search treatments...')}
                      className="ps-8 h-7 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    {diagram.filteredCatalog.map((treatment: { id: string; name: string; color: string; code?: string | null; price?: number }) => (
                      <CatalogCard
                        key={treatment.id}
                        treatment={treatment}
                        overriddenPrice={diagram.priceOverrides.get(treatment.id)}
                        onClickCard={() =>
                          diagram.openPriceOverrideDialog({
                            treatmentId: treatment.id,
                            treatmentName: treatment.name,
                            originalPrice: treatment.price ?? 0,
                            overriddenPrice: diagram.priceOverrides.get(treatment.id) ?? null,
                          })
                        }
                      />
                    ))}
                    {diagram.filteredCatalog.length === 0 && (
                      <p className="text-xs text-text-tertiary py-2 text-center">
                        {t('teethDiagram.noTreatmentsFound', 'No treatments found')}
                      </p>
                    )}
                  </div>
                </div>
              </AccordionPanel>
            </AccordionItem>
            <AccordionItem value="history">
              <AccordionTrigger className="py-2.5">
                <div className="flex items-center gap-2">
                  <ClockCounterClockwiseIcon className="size-4 text-text-tertiary" weight="bold" />
                  <span className="text-xs font-semibold">
                    {t('teethDiagram.treatmentHistory', 'Treatment History')}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionPanel className="pb-2">
                <TreatmentHistorySection diagram={diagram} t={t} />
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        </div>
      </ScrollArea>
    </div>
  );
}
