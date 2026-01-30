import { useState } from 'react';

import {
  CaretUpIcon,
  CheckCircleIcon,
  InfoIcon,
  PillIcon,
  PlusIcon,
  PuzzlePieceIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogCancelButton,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { Visit } from '@/schemas/pages/_app/patient-detail/add-treatment-plan-dialog';

import { QuantitySelector } from './quantity-selector';

// Mock data for components (to be replaced with real data later)
const MOCK_COMPONENTS = [
  {
    id: '1',
    name: 'Anesthetic',
    stockLeft: 200,
    includeInService: true,
    freeItems: 0,
    additionalItems: 0
  },
  {
    id: '2',
    name: 'Composite Porseline',
    stockLeft: 3123,
    includeInService: false,
    freeItems: 3,
    additionalItems: 2
  }
];

// Mock data for medicines (to be replaced with real data later)
const MOCK_MEDICINES = [
  { id: '1', name: 'Asam Menefamat', stockLeft: 214, isPaid: true },
  { id: '2', name: 'Paracetamol', stockLeft: 150, isPaid: false },
  { id: '3', name: 'Ibuprofen', stockLeft: 89, isPaid: true }
];

// Tooth number to name mapping
const TOOTH_NAMES: Record<number, string> = {
  1: 'Third Molar',
  2: 'Second Molar',
  3: 'First Molar',
  4: 'Second Premolar',
  5: 'First Premolar',
  6: 'Canine',
  7: 'Lateral Incisor',
  8: 'Central Incisor',
  9: 'Central Incisor',
  10: 'Lateral Incisor',
  11: 'Canine',
  12: 'First Premolar',
  13: 'Second Premolar',
  14: 'First Molar',
  15: 'Second Molar',
  16: 'Third Molar',
  17: 'Third Molar',
  18: '2nd Molars',
  19: '3rd Molars',
  20: 'Second Premolar',
  21: 'First Premolar',
  22: 'Canine',
  23: 'Lateral Incisor',
  24: 'Central Incisor',
  25: 'Central Incisor',
  26: 'Lateral Incisor',
  27: 'Canine',
  28: 'First Premolar',
  29: 'Second Premolar',
  30: 'First Molar',
  31: 'Second Molar',
  32: 'Third Molar'
};

function getToothDisplayName(toothNumber: number): string {
  return TOOTH_NAMES[toothNumber] || `Tooth ${toothNumber}`;
}

interface ComponentItem {
  id: string;
  name: string;
  quantity: number;
  stockLeft: number;
  includeInService: boolean;
  freeItems: number;
  additionalItems: number;
}

interface MedicineItem {
  id: string;
  name: string;
  quantity: number;
  stockLeft: number;
  isPaid: boolean;
}

interface VisitSummaryData {
  visitId: string;
  components: ComponentItem[];
  medicines: MedicineItem[];
}

interface TreatmentSummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visits: Visit[];
  onSave: () => void;
  isSubmitting: boolean;
}

// Animation configurations
const accordionAnimation = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: {
    height: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
    opacity: { duration: 0.2, ease: 'easeInOut' }
  }
};

export function TreatmentSummaryDialog(props: TreatmentSummaryDialogProps) {
  const { open, onOpenChange, visits, onSave, isSubmitting } = props;
  const { t } = useTranslation();
  const [expandedVisits, setExpandedVisits] = useState<Set<string>>(
    new Set(visits[0]?.id ? [visits[0].id] : [])
  );

  // State for mock data per visit
  const [visitData, setVisitData] = useState<Map<string, VisitSummaryData>>(
    () => {
      const initial = new Map<string, VisitSummaryData>();
      visits.forEach((visit) => {
        initial.set(visit.id, {
          visitId: visit.id,
          components: MOCK_COMPONENTS.map((c) => ({
            ...c,
            quantity: c.freeItems > 0 ? c.freeItems + c.additionalItems : 1
          })),
          medicines: [
            {
              ...MOCK_MEDICINES[0],
              quantity: 1
            }
          ]
        });
      });
      return initial;
    }
  );

  const toggleVisit = (visitId: string) => {
    setExpandedVisits((prev) => {
      const next = new Set(prev);
      if (next.has(visitId)) {
        next.delete(visitId);
      } else {
        next.add(visitId);
      }
      return next;
    });
  };

  const updateComponentQuantity = (
    visitId: string,
    componentId: string,
    quantity: number
  ) => {
    setVisitData((prev) => {
      const next = new Map(prev);
      const data = next.get(visitId);
      if (data) {
        const updatedComponents = data.components.map((c) =>
          c.id === componentId ? { ...c, quantity } : c
        );
        next.set(visitId, { ...data, components: updatedComponents });
      }
      return next;
    });
  };

  const removeComponent = (visitId: string, componentId: string) => {
    setVisitData((prev) => {
      const next = new Map(prev);
      const data = next.get(visitId);
      if (data) {
        const updatedComponents = data.components.filter(
          (c) => c.id !== componentId
        );
        next.set(visitId, { ...data, components: updatedComponents });
      }
      return next;
    });
  };

  const updateMedicineQuantity = (
    visitId: string,
    medicineId: string,
    quantity: number
  ) => {
    setVisitData((prev) => {
      const next = new Map(prev);
      const data = next.get(visitId);
      if (data) {
        const updatedMedicines = data.medicines.map((m) =>
          m.id === medicineId ? { ...m, quantity } : m
        );
        next.set(visitId, { ...data, medicines: updatedMedicines });
      }
      return next;
    });
  };

  const removeMedicine = (visitId: string, medicineId: string) => {
    setVisitData((prev) => {
      const next = new Map(prev);
      const data = next.get(visitId);
      if (data) {
        const updatedMedicines = data.medicines.filter(
          (m) => m.id !== medicineId
        );
        next.set(visitId, { ...data, medicines: updatedMedicines });
      }
      return next;
    });
  };

  const addMedicine = (visitId: string, medicineId: string) => {
    const medicine = MOCK_MEDICINES.find((m) => m.id === medicineId);
    if (!medicine) return;

    setVisitData((prev) => {
      const next = new Map(prev);
      const data = next.get(visitId);
      if (data) {
        // Check if medicine already exists
        if (data.medicines.some((m) => m.id === medicineId)) return next;

        const newMedicine: MedicineItem = {
          ...medicine,
          quantity: 1
        };
        next.set(visitId, {
          ...data,
          medicines: [...data.medicines, newMedicine]
        });
      }
      return next;
    });
  };

  const filteredVisits = visits.filter((visit) => visit.name.trim() !== '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:max-w-[560px] p-0 overflow-hidden">
        <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-4 pb-3 bg-background-surface border-b border-border-subtle">
          <DialogTitle>{t('treatmentPlanPage.treatmentSummary')}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col max-h-[60vh] overflow-hidden">
          {/* Info Banner */}
          <div className="mx-6 mt-4 mb-2 flex items-start gap-3 rounded-xl bg-primary/10 border border-primary/20 px-4 py-3">
            <InfoIcon
              size={20}
              weight="fill"
              className="text-primary shrink-0 mt-0.5"
            />
            <p className="text-sm text-primary">
              {t('treatmentPlanPage.summaryInfoBanner')}
            </p>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            {filteredVisits.length === 0 ? (
              <div className="text-center py-8 text-text-secondary">
                {t('treatmentPlanPage.noVisitsToSummarize')}
              </div>
            ) : (
              filteredVisits.map((visit) => (
                <VisitAccordionCard
                  key={visit.id}
                  visit={visit}
                  isExpanded={expandedVisits.has(visit.id)}
                  onToggle={() => toggleVisit(visit.id)}
                  data={visitData.get(visit.id)}
                  onComponentQuantityChange={(componentId, quantity) =>
                    updateComponentQuantity(visit.id, componentId, quantity)
                  }
                  onRemoveComponent={(componentId) =>
                    removeComponent(visit.id, componentId)
                  }
                  onMedicineQuantityChange={(medicineId, quantity) =>
                    updateMedicineQuantity(visit.id, medicineId, quantity)
                  }
                  onRemoveMedicine={(medicineId) =>
                    removeMedicine(visit.id, medicineId)
                  }
                  onAddMedicine={(medicineId) =>
                    addMedicine(visit.id, medicineId)
                  }
                  availableMedicines={MOCK_MEDICINES}
                />
              ))
            )}
          </div>
        </div>

        <DialogFooter className="px-6 py-4">
          <DialogCancelButton className="min-w-24 flex-1">
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            type="button"
            variant="primary"
            className="min-w-24 flex-1"
            onClick={onSave}
            disabled={isSubmitting}
            loading={isSubmitting}
          >
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface VisitAccordionCardProps {
  visit: Visit;
  isExpanded: boolean;
  onToggle: () => void;
  data?: VisitSummaryData;
  onComponentQuantityChange: (componentId: string, quantity: number) => void;
  onRemoveComponent: (componentId: string) => void;
  onMedicineQuantityChange: (medicineId: string, quantity: number) => void;
  onRemoveMedicine: (medicineId: string) => void;
  onAddMedicine: (medicineId: string) => void;
  availableMedicines: typeof MOCK_MEDICINES;
}

function VisitAccordionCard(props: VisitAccordionCardProps) {
  const {
    visit,
    isExpanded,
    onToggle,
    data,
    onComponentQuantityChange,
    onRemoveComponent,
    onMedicineQuantityChange,
    onRemoveMedicine,
    onAddMedicine,
    availableMedicines
  } = props;
  const { t } = useTranslation();

  const teethData = Object.values(visit.teethData || {});
  const price = visit.price ?? 0;

  return (
    <div className="rounded-xl border border-border-default bg-background-base overflow-hidden">
      {/* Accordion Trigger */}
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-background-surface/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <CaretUpIcon size={18} weight="bold" className="text-text-tertiary" />
          </motion.div>
          <span className="font-semibold text-text-primary">{visit.name}</span>
        </div>
        <span className="font-semibold text-text-primary">
          ${price.toFixed(2)}
        </span>
      </button>

      {/* Accordion Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="content"
            initial={accordionAnimation.initial}
            animate={accordionAnimation.animate}
            exit={accordionAnimation.exit}
            transition={accordionAnimation.transition}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              {/* Treated Teeth Section */}
              {teethData.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-text-tertiary uppercase tracking-wide">
                    {t('treatmentPlanPage.treatedTeeth')}
                  </span>
                  <div className="space-y-1.5">
                    {teethData.map((tooth) => (
                      <div
                        key={tooth.toothNumber}
                        className="flex items-center gap-2"
                      >
                        <div className="size-2 rounded-full bg-success" />
                        <span className="text-sm text-text-primary">
                          {getToothDisplayName(tooth.toothNumber)} (
                          {tooth.toothNumber})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Components Section */}
              <div className="space-y-3">
                {/* Component Header Card */}
                <div className="flex items-start gap-3 rounded-xl bg-background-surface px-4 py-3">
                  <div className="rounded-lg bg-background-base p-2 border border-border-default">
                    <PuzzlePieceIcon
                      size={20}
                      weight="duotone"
                      className="text-text-secondary"
                    />
                  </div>
                  <div>
                    <h4 className="font-medium text-text-primary">
                      {t('treatmentPlanPage.componentUsed')}
                    </h4>
                    <p className="text-sm text-text-tertiary">
                      {t('treatmentPlanPage.componentUsedDescription')}
                    </p>
                  </div>
                </div>

                {/* Component Items */}
                {data?.components.map((component) => (
                  <ComponentItemRow
                    key={component.id}
                    component={component}
                    onQuantityChange={(quantity) =>
                      onComponentQuantityChange(component.id, quantity)
                    }
                    onRemove={() => onRemoveComponent(component.id)}
                  />
                ))}

                {/* Add Component Button */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <PlusIcon size={16} weight="bold" />
                  {t('treatmentPlanPage.addComponent')}
                </Button>
              </div>

              <Separator />

              {/* Medicine Section */}
              <div className="space-y-3">
                {/* Medicine Header Card */}
                <div className="flex items-start gap-3 rounded-xl bg-background-surface px-4 py-3">
                  <div className="rounded-lg bg-background-base p-2 border border-border-default">
                    <PillIcon
                      size={20}
                      weight="duotone"
                      className="text-text-secondary"
                    />
                  </div>
                  <div>
                    <h4 className="font-medium text-text-primary">
                      {t('treatmentPlanPage.medicine')}
                    </h4>
                    <p className="text-sm text-text-tertiary">
                      {t('treatmentPlanPage.medicineDescription')}
                    </p>
                  </div>
                </div>

                {/* Medicine Selector and Items */}
                <div className="space-y-3">
                  {/* Medicine Dropdown */}
                  <Select
                    onValueChange={(value) => onAddMedicine(value)}
                    value=""
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue
                        placeholder={t('treatmentPlanPage.selectMedicine')}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {availableMedicines
                        .filter(
                          (m) => !data?.medicines.some((dm) => dm.id === m.id)
                        )
                        .map((medicine) => (
                          <SelectItem key={medicine.id} value={medicine.id}>
                            {medicine.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>

                  {/* Added Medicines */}
                  {data?.medicines.map((medicine) => (
                    <MedicineItemRow
                      key={medicine.id}
                      medicine={medicine}
                      onQuantityChange={(quantity) =>
                        onMedicineQuantityChange(medicine.id, quantity)
                      }
                      onRemove={() => onRemoveMedicine(medicine.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ComponentItemRowProps {
  component: ComponentItem;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

function ComponentItemRow(props: ComponentItemRowProps) {
  const { component, onQuantityChange, onRemove } = props;
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex-1 min-w-0">
        <div className="font-medium text-text-primary">{component.name}</div>
        {component.includeInService ? (
          <div className="flex items-center gap-1 text-xs text-text-tertiary">
            <InfoIcon size={12} weight="fill" />
            <span>{t('treatmentPlanPage.includeInService')}</span>
          </div>
        ) : component.freeItems > 0 ? (
          <div className="text-xs text-primary">
            <InfoIcon
              size={12}
              weight="fill"
              className="inline-block me-1 align-middle"
            />
            <span>
              {t('treatmentPlanPage.freeComponentItem', {
                count: component.freeItems
              })}
            </span>
            {component.additionalItems > 0 && (
              <>
                ,<br />
                <span>
                  {t('treatmentPlanPage.additionalComponentItem', {
                    count: component.additionalItems
                  })}
                </span>
              </>
            )}
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <QuantitySelector
          value={component.quantity}
          onChange={onQuantityChange}
          min={0}
          max={component.stockLeft}
        />
        <span className="text-sm text-text-tertiary whitespace-nowrap">
          {component.stockLeft} {t('treatmentPlanPage.left')}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="p-1.5 rounded-lg text-error/70 hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
          aria-label="Remove component"
        >
          <TrashIcon size={18} weight="regular" />
        </button>
      </div>
    </div>
  );
}

interface MedicineItemRowProps {
  medicine: MedicineItem;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

function MedicineItemRow(props: MedicineItemRowProps) {
  const { medicine, onQuantityChange, onRemove } = props;
  const { t } = useTranslation();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="font-medium text-text-primary">{medicine.name}</div>
        </div>
        <div className="flex items-center gap-3">
          <QuantitySelector
            value={medicine.quantity}
            onChange={onQuantityChange}
            min={1}
            max={medicine.stockLeft}
          />
          <span className="text-sm text-text-tertiary whitespace-nowrap">
            {medicine.stockLeft} {t('treatmentPlanPage.left')}
          </span>
          <button
            type="button"
            onClick={onRemove}
            className="p-1.5 rounded-lg text-error/70 hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
            aria-label="Remove medicine"
          >
            <TrashIcon size={18} weight="regular" />
          </button>
        </div>
      </div>
      {medicine.isPaid && (
        <div className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircleIcon size={16} weight="fill" />
          <span>{t('treatmentPlanPage.paidMedicine')}</span>
        </div>
      )}
    </div>
  );
}
