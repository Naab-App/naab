import { useCallback, useMemo } from 'react';
import {
  CaretDownIcon,
  CaretUpIcon,
  PrescriptionIcon,
  XIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { PrescriptionFormValues } from './prescription-dialog';
import { CreatableCombobox } from '@/components/common/creatable-combobox';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { MedicationSuggestion } from '@/hooks/common/use-medication-suggestions';
import { cn } from '@/utils/common/cn';

interface MedicationCardProps {
  index: number;
  totalCount: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  form: UseFormReturn<PrescriptionFormValues>;
  medicationSuggestions?: MedicationSuggestion[];
}

export function MedicationCard(props: MedicationCardProps) {
  const { t } = useTranslation();
  const { index, totalCount, isExpanded, form } = props;

  const drugName = form.watch(`medications.${index}.drugName`);
  const dosage = form.watch(`medications.${index}.dosage`);

  const suggestionMap = useMemo(() => {
    const map = new Map<string, MedicationSuggestion>();
    for (const suggestion of props.medicationSuggestions ?? []) {
      const key = suggestion.drugName.trim().toLowerCase();
      if (!key || map.has(key)) continue;
      map.set(key, suggestion);
    }

    return map;
  }, [props.medicationSuggestions]);

  const medicineOptionNames = useMemo(
    () =>
      Array.from(suggestionMap.values())
        .sort((a, b) => a.drugName.localeCompare(b.drugName))
        .map((s) => s.drugName),
    [suggestionMap]
  );

  const handleDrugNameChange = useCallback(
    (selectedDrugName: string) => {
      form.setValue(`medications.${index}.drugName`, selectedDrugName, {
        shouldValidate: true,
        shouldDirty: true
      });

      const suggestion = suggestionMap.get(
        selectedDrugName.toLowerCase().trim()
      );
      if (!suggestion) return;

      form.setValue(`medications.${index}.dosage`, suggestion.dosage ?? '', {
        shouldDirty: true
      });
      form.setValue(`medications.${index}.route`, suggestion.route ?? '', {
        shouldDirty: true
      });
      form.setValue(
        `medications.${index}.frequency`,
        suggestion.frequency ?? '',
        {
          shouldDirty: true
        }
      );
      form.setValue(
        `medications.${index}.duration`,
        suggestion.duration ?? '',
        {
          shouldDirty: true
        }
      );
      form.setValue(
        `medications.${index}.specialInstructions`,
        suggestion.specialInstructions ?? '',
        { shouldDirty: true }
      );
    },
    [form, index, suggestionMap]
  );

  return (
    <div className="flex-1 rounded-xl border border-border-subtle bg-background-surface/50 overflow-hidden transition-shadow hover:shadow-sm">
      <div
        className={cn(
          'flex items-center justify-between px-4 py-3 cursor-pointer select-none',
          isExpanded && 'border-b border-border-subtle'
        )}
        onClick={props.onToggleExpand}
      >
        <div className="flex items-center gap-2 min-w-0">
          <PrescriptionIcon
            size={18}
            weight="duotone"
            className="text-text-tertiary shrink-0"
          />
          <span className="text-sm font-medium text-text-primary truncate">
            {drugName
              ? `${drugName}${dosage ? ` — ${dosage}` : ''}`
              : t('patientDetail.prescriptions.dialog.medicationNumber', {
                  number: index + 1
                })}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="iconXs"
            className="text-text-tertiary hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              props.onRemove();
            }}
            disabled={totalCount <= 1}
            tabIndex={-1}
            title={t('patientDetail.prescriptions.dialog.removeMedication')}
          >
            <XIcon size={16} weight="bold" />
          </Button>
          {isExpanded ? (
            <CaretUpIcon size={16} className="text-text-tertiary" />
          ) : (
            <CaretDownIcon size={16} className="text-text-tertiary" />
          )}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-4 py-4 space-y-4">
              <FormField
                control={form.control}
                name={`medications.${index}.drugName`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>
                      {t('patientDetail.prescriptions.dialog.drugName')}
                    </FormLabel>
                    <FormControl>
                      <CreatableCombobox
                        options={medicineOptionNames}
                        value={field.value ?? ''}
                        onChange={handleDrugNameChange}
                        placeholder={t(
                          'prescriptionsPage.drugCombobox.placeholder'
                        )}
                        size="default"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name={`medications.${index}.dosage`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('patientDetail.prescriptions.dialog.dosage')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t(
                            'patientDetail.prescriptions.dialog.dosagePlaceholder'
                          )}
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`medications.${index}.route`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('patientDetail.prescriptions.dialog.route')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t(
                            'patientDetail.prescriptions.dialog.routePlaceholder'
                          )}
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name={`medications.${index}.frequency`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('patientDetail.prescriptions.dialog.frequency')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t(
                            'patientDetail.prescriptions.dialog.frequencyPlaceholder'
                          )}
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`medications.${index}.duration`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('patientDetail.prescriptions.dialog.duration')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t(
                            'patientDetail.prescriptions.dialog.durationPlaceholder'
                          )}
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name={`medications.${index}.specialInstructions`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t(
                        'patientDetail.prescriptions.dialog.specialInstructions'
                      )}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t(
                          'patientDetail.prescriptions.dialog.specialInstructionsPlaceholder'
                        )}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
