import { memo, useMemo, useState } from 'react';

import {
  ClockCounterClockwiseIcon,
  CurrencyDollarIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  TrashIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput
} from '@/components/ui/input-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn, formatCurrency } from '@/utils/common';

interface SidebarCatalogProps {
  diagram: TeethDiagramHook;
}

const CatalogCard = memo(function CatalogCard(props: {
  treatment: {
    id: string;
    name: string;
    color: string;
    code?: string | null;
    price?: number;
  };
  overriddenPrice: number | undefined;
  onClickCard: () => void;
}) {
  const { treatment, overriddenPrice } = props;
  const displayPrice = overriddenPrice ?? treatment.price ?? 0;

  return (
    <button
      type="button"
      onClick={props.onClickCard}
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-start',
        'border-border-default/60 bg-background-default hover:border-border-default hover:bg-background-surface/50 transition-all duration-100'
      )}
    >
      <span
        className="size-3.5 rounded-full shrink-0 ring-1 ring-black/5"
        style={{ backgroundColor: treatment.color }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">
          {treatment.name}
        </p>
        {treatment.code && (
          <p className="text-xs text-text-tertiary truncate">
            {treatment.code}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {overriddenPrice !== undefined && (
          <PencilSimpleIcon className="size-3.5 text-primary" />
        )}
        <span className="text-sm font-medium text-text-secondary tabular-nums">
          {formatCurrency(displayPrice)}
        </span>
      </div>
    </button>
  );
});

const VisitTreatmentsSection = memo(function VisitTreatmentsSection(props: {
  diagram: TeethDiagramHook;
  t: ReturnType<typeof import('react-i18next').useTranslation>['t'];
}) {
  const { diagram, t } = props;
  const visit = diagram.selectedVisit;

  if (!visit) return null;

  return (
    <div className="space-y-2">
      {visit.toothTreatments.length === 0 ? (
        <div className="flex flex-col items-center py-6 text-center">
          <ListBulletsIcon
            className="size-8 text-text-tertiary/40 mb-2"
            weight="duotone"
          />
          <p className="text-sm text-text-tertiary">
            {t(
              'teethDiagram.noTreatmentsInVisit',
              'No treatments in this visit'
            )}
          </p>
        </div>
      ) : (
        visit.toothTreatments.map((tt) => (
          <div
            key={tt.id}
            className="group flex items-center gap-2.5 rounded-lg border border-border-default/50 px-3 py-2 bg-background-default hover:border-border-default transition-colors duration-100"
          >
            <span
              className="size-3 rounded-full shrink-0 ring-1 ring-black/5"
              style={{ backgroundColor: tt.treatmentColor }}
            />
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 font-mono shrink-0"
            >
              #{tt.toothNumber}
            </Badge>
            <span className="text-sm text-text-secondary truncate flex-1">
              {tt.treatmentName}
            </span>
            <InlinePrice
              price={tt.effectivePrice}
              onPriceChange={(newPrice) =>
                diagram.updateToothTreatmentPrice(visit.id, tt.id, newPrice)
              }
            />
            <Button
              variant="ghost"
              size="equal"
              className="size-6 opacity-0 group-hover:opacity-100 transition-opacity duration-100"
              onClick={() => diagram.removeToothTreatment(visit.id, tt.id)}
            >
              <TrashIcon className="size-3.5 text-error" />
            </Button>
          </div>
        ))
      )}
      {visit.toothTreatments.length > 0 && (
        <>
          <Separator />
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold uppercase text-text-tertiary tracking-wider">
              {t('teethDiagram.total', 'Total')}
            </span>
            <span className="text-sm font-semibold text-text-primary tabular-nums">
              {formatCurrency(visit.totalPrice)}
            </span>
          </div>
        </>
      )}
    </div>
  );
});

function InlinePrice(props: {
  price: number;
  onPriceChange: (price: number | null) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(props.price));

  if (isEditing) {
    return (
      <Input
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
        className="w-18 h-7 text-xs text-end tabular-nums px-2"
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
      className="text-sm text-text-secondary tabular-nums hover:text-primary transition-colors"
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
  const selectedToothNumber = diagram.selectedToothNumber;

  const grouped = useMemo(() => {
    const groups: Record<string, typeof history> = {};
    for (const item of history) {
      const dateKey = item.visitDate
        ? new Date(item.visitDate).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })
        : t('teethDiagram.noDate', 'No date');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(item);
    }
    return groups;
  }, [history, t]);

  return (
    <div className="space-y-3">
      {selectedToothNumber && (
        <div className="flex items-center gap-2">
          <Badge variant="default">#{selectedToothNumber}</Badge>
          <span className="text-xs text-primary flex-1">
            {t('teethDiagram.filteringByTooth', 'Filtering by tooth')}
          </span>
          <Button
            variant="ghost"
            size="equal"
            className="size-6"
            onClick={() => diagram.selectTooth(selectedToothNumber)}
          >
            <XIcon className="size-3.5" weight="bold" />
          </Button>
        </div>
      )}
      {history.length === 0 ? (
        <div className="flex flex-col items-center py-6 text-center">
          <ClockCounterClockwiseIcon
            className="size-8 text-text-tertiary/40 mb-2"
            weight="duotone"
          />
          <p className="text-sm text-text-tertiary">
            {t('teethDiagram.noHistory', 'No treatment history')}
          </p>
        </div>
      ) : (
        Object.entries(grouped).map(([dateKey, items]) => (
          <div key={dateKey}>
            <span className="text-xs font-semibold text-text-tertiary">
              {dateKey}
            </span>
            <div className="mt-1.5 space-y-0.5">
              {items.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-background-surface/50 transition-colors duration-100"
                >
                  <span
                    className="size-2.5 rounded-full shrink-0 ring-1 ring-black/5"
                    style={{ backgroundColor: h.treatmentColor }}
                  />
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 py-0 font-mono shrink-0"
                  >
                    #{h.toothNumber}
                  </Badge>
                  <span className="text-sm text-text-secondary truncate flex-1">
                    {h.treatmentName}
                  </span>
                  <span className="text-xs text-text-tertiary tabular-nums shrink-0">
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
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-border-default/60">
        <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
          {t('teethDiagram.treatmentCatalog', 'Treatment Catalog')}
          <Badge variant="secondary" className="text-[10px] tabular-nums">
            {diagram.treatmentsCatalog.length}
          </Badge>
        </h3>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-3 py-2">
          <Accordion defaultValue={defaultOpenSections} multiple>
            {diagram.selectedVisit && (
              <AccordionItem value="visit-treatments">
                <AccordionTrigger className="py-2.5">
                  <div className="flex items-center gap-2">
                    <ListBulletsIcon
                      className="size-4 text-text-tertiary"
                      weight="bold"
                    />
                    <span className="text-sm font-semibold">
                      {t('teethDiagram.visitTreatments', 'Visit Treatments')}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] tabular-nums"
                    >
                      {diagram.selectedVisit.toothTreatments.length}
                    </Badge>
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
                  <CurrencyDollarIcon
                    className="size-4 text-text-tertiary"
                    weight="bold"
                  />
                  <span className="text-sm font-semibold">
                    {t('teethDiagram.treatments', 'Treatments')}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionPanel className="pb-2">
                <div className="space-y-2.5">
                  <InputGroup className="h-8">
                    <InputGroupAddon>
                      <MagnifyingGlassIcon className="size-4" />
                    </InputGroupAddon>
                    <InputGroupInput
                      value={diagram.catalogSearch}
                      onChange={(e) => diagram.setCatalogSearch(e.target.value)}
                      placeholder={t(
                        'teethDiagram.searchTreatments',
                        'Search treatments...'
                      )}
                      className="text-sm"
                    />
                  </InputGroup>
                  <div className="space-y-1.5">
                    {diagram.filteredCatalog.map(
                      (treatment: {
                        id: string;
                        name: string;
                        color: string;
                        code?: string | null;
                        price?: number;
                      }) => (
                        <CatalogCard
                          key={treatment.id}
                          treatment={treatment}
                          overriddenPrice={diagram.priceOverrides.get(
                            treatment.id
                          )}
                          onClickCard={() =>
                            diagram.openPriceOverrideDialog({
                              treatmentId: treatment.id,
                              treatmentName: treatment.name,
                              originalPrice: treatment.price ?? 0,
                              overriddenPrice:
                                diagram.priceOverrides.get(treatment.id) ?? null
                            })
                          }
                        />
                      )
                    )}
                    {diagram.filteredCatalog.length === 0 && (
                      <div className="flex flex-col items-center py-6 text-center">
                        <CurrencyDollarIcon
                          className="size-8 text-text-tertiary/40 mb-2"
                          weight="duotone"
                        />
                        <p className="text-sm text-text-tertiary">
                          {t(
                            'teethDiagram.noTreatmentsFound',
                            'No treatments found'
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </AccordionPanel>
            </AccordionItem>
            <AccordionItem value="history">
              <AccordionTrigger className="py-2.5">
                <div className="flex items-center gap-2">
                  <ClockCounterClockwiseIcon
                    className="size-4 text-text-tertiary"
                    weight="bold"
                  />
                  <span className="text-sm font-semibold">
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
