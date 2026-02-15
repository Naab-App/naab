import {
  MagnifyingGlassIcon,
  PaletteIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DraggableTreatmentCard,
  type DraggableTreatment
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface SidebarTreatmentsDndProps {
  diagram: TeethDiagramHook;
}

export function SidebarTreatmentsDnd(props: SidebarTreatmentsDndProps) {
  const { diagram } = props;
  const { t } = useTranslation();
  const isViewOnly = diagram.isSelectedVisitLocked;

  return (
    <div
      className={cn(
        'relative flex w-80 shrink-0 flex-col border-s border-border-default/60 bg-background-base',
        isViewOnly && 'pointer-events-none'
      )}
    >
      {isViewOnly && (
        <div
          className="absolute inset-0 z-10 bg-black/10 dark:bg-black/25"
          aria-hidden
        />
      )}
      <div className="border-b border-border-default/60 px-3 py-3">
        <Input
          value={diagram.catalogSearch}
          onChange={(event) => diagram.setCatalogSearch(event.target.value)}
          placeholder={t('teethDiagram.searchTreatments')}
          size="md"
          prefixIcon={<MagnifyingGlassIcon className="size-4" />}
          className="w-full"
        />
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2.5 space-y-2">
          {diagram.filteredCatalog.map(
            (treatment: DraggableTreatment) => (
              <DraggableTreatmentCard
                key={treatment.id}
                treatment={treatment}
              />
            )
          )}
          {diagram.filteredCatalog.length === 0 && (
            <div className="flex flex-col items-center py-8 text-center">
              <PaletteIcon
                className="size-8 text-text-tertiary/40 mb-2"
                weight="duotone"
              />
              <p className="text-sm text-text-tertiary">
                {t('teethDiagram.noTreatmentsFound')}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
