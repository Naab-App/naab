import { useMemo } from 'react';
import {
  ClockCounterClockwiseIcon,
  CurrencyDollarIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { SidebarCatalogCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-catalog-card';
import { SidebarCatalogTreatmentHistorySection } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-catalog-treatment-history-section';
import { SidebarCatalogVisitTreatmentsSection } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-catalog-visit-treatments-section';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { parseNumeric } from '@/utils/common/currency';

interface SidebarCatalogProps {
  diagram: TeethDiagramHook;
}

export function SidebarCatalog(props: SidebarCatalogProps) {
  const { diagram } = props;
  const { t } = useTranslation();
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const isCatalogEmpty = diagram.isTreatmentsCatalogEmpty;

  const defaultOpenSections = useMemo(() => {
    const sections: string[] = ['catalog'];
    if (diagram.selectedVisit) {
      sections.push('visit-treatments');
    }

    return sections;
  }, [diagram.selectedVisit]);

  const isViewOnly = diagram.isSelectedVisitLocked;

  return (
    <div className="relative flex flex-col w-90 shrink-0 m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
      {isViewOnly && (
        <div className="absolute inset-0 z-10 cursor-not-allowed" aria-hidden />
      )}
      <ScrollArea className="flex-1 min-h-0" hideScrollbar>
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
                      {useVisits
                        ? t('teethDiagram.visitTreatments')
                        : t('teethDiagram.invoiceTreatments')}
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
                  <SidebarCatalogVisitTreatmentsSection
                    diagram={diagram}
                    t={t}
                  />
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
                    {t('teethDiagram.treatments')}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionPanel className="pb-2">
                <div className="space-y-2.5">
                  <Input
                    value={diagram.catalogSearch}
                    onChange={(event) =>
                      diagram.setCatalogSearch(event.target.value)
                    }
                    placeholder={t(
                      'teethDiagram.searchTreatments',
                      'Search treatments...'
                    )}
                    size="md"
                    prefixIcon={<MagnifyingGlassIcon className="size-4" />}
                  />
                  <div className="space-y-2">
                    {diagram.filteredCatalog.map((treatment) => (
                      <SidebarCatalogCard
                        key={treatment.id}
                        treatment={{
                          id: treatment.id,
                          name: treatment.name,
                          color: treatment.color,
                          code: treatment.code,
                          price: parseNumeric(treatment.price)
                        }}
                        overriddenPrice={diagram.priceOverrides.get(
                          treatment.id
                        )}
                        onClickCard={() => {
                          if (!diagram.selectedVisit) return;

                          diagram.openPriceOverrideDialog({
                            treatmentId: treatment.id,
                            treatmentName: treatment.name,
                            originalPrice: parseNumeric(treatment.price),
                            overriddenPrice:
                              diagram.priceOverrides.get(treatment.id) ?? null
                          });
                        }}
                      />
                    ))}
                    {diagram.filteredCatalog.length === 0 && (
                      <div className="flex items-center justify-center py-6">
                        <Empty>
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <CurrencyDollarIcon
                                className="size-5"
                                weight="duotone"
                              />
                            </EmptyMedia>
                            <EmptyTitle>
                              {isCatalogEmpty
                                ? t(
                                    'teethDiagram.noTreatmentsFound',
                                    'No treatments found'
                                  )
                                : t(
                                    'teethDiagram.noTreatmentsCriteriaTitle',
                                    'No matching treatments'
                                  )}
                            </EmptyTitle>
                            <EmptyDescription>
                              {isCatalogEmpty
                                ? t(
                                    'teethDiagram.noTreatmentsInCatalogDescription',
                                    'No treatments in your catalog yet.'
                                  )
                                : t(
                                    'teethDiagram.noTreatmentsCriteriaDescription',
                                    "Your criteria doesn't match what's currently in here."
                                  )}
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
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
                    {t('teethDiagram.treatmentHistory')}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionPanel className="pb-2">
                <SidebarCatalogTreatmentHistorySection
                  diagram={diagram}
                  t={t}
                />
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        </div>
      </ScrollArea>
    </div>
  );
}
