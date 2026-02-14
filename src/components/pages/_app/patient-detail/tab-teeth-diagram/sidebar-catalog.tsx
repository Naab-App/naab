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
  InputGroup,
  InputGroupAddon,
  InputGroupInput
} from '@/components/ui/input-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface SidebarCatalogProps {
  diagram: TeethDiagramHook;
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
          {t('teethDiagram.treatmentCatalog')}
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
                      {t('teethDiagram.visitTreatments')}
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
                  <InputGroup className="h-8">
                    <InputGroupAddon>
                      <MagnifyingGlassIcon className="size-4" />
                    </InputGroupAddon>
                    <InputGroupInput
                      value={diagram.catalogSearch}
                      onChange={(event) =>
                        diagram.setCatalogSearch(event.target.value)
                      }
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
                        <SidebarCatalogCard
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
