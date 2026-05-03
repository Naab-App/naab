import type {
  PriceOverrideState,
  TeethDiagramHook
} from '@/hooks/pages/_app/patient-detail/teeth-diagram';

export type SidebarTreatmentCatalogItem =
  TeethDiagramHook['filteredCatalog'][number];

export interface SidebarTreatmentsDndDiagram {
  selectedVisitId: string | null;
  catalogSearch: string;
  setCatalogSearch: (value: string) => void;
  treatmentsCatalog: SidebarTreatmentCatalogItem[];
  isTreatmentsCatalogEmpty: boolean;
  filteredCatalog: SidebarTreatmentCatalogItem[];
  isCatalogFiltering: boolean;
  priceOverridesKey: string;
  priceOverridesSize: number;
  getOverriddenPrice: (treatmentId: string) => number | undefined;
  openPriceOverrideDialog: (state: PriceOverrideState) => void;
  canOpenPriceOverride: boolean;
}
