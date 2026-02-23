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
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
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

  const medicineOptions = useMemo(() => {
    const uniqueOptions = new Map<string, MedicationSuggestion>();

    for (const suggestion of props.medicationSuggestions ?? []) {
      const key = suggestion.drugName.trim().toLowerCase();
      if (!key || uniqueOptions.has(key)) continue;
      uniqueOptions.set(key, suggestion);
    }

    const currentDrugName = (drugName ?? '').trim();
    const currentKey = currentDrugName.toLowerCase();
    if (currentDrugName && !uniqueOptions.has(currentKey)) {
      uniqueOptions.set(currentKey, {
        drugName: currentDrugName,
        dosage: form.getValues(`medications.${index}.dosage`) ?? null,
        route: form.getValues(`medications.${index}.route`) ?? null,
        frequency: form.getValues(`medications.${index}.frequency`) ?? null,
        duration: form.getValues(`medications.${index}.duration`) ?? null,
        specialInstructions:
          form.getValues(`medications.${index}.specialInstructions`) ?? null
      });
    }

    return Array.from(uniqueOptions.values()).sort((a, b) =>
      a.drugName.localeCompare(b.drugName)
    );
  }, [props.medicationSuggestions, drugName, form, index]);

  const handleMedicineSelect = useCallback(
    (selectedDrugName: string) => {
      const selectedOption = medicineOptions.find(
        (option) => option.drugName === selectedDrugName
      );
      if (!selectedOption) return;

      form.setValue(
        `medications.${index}.dosage`,
        selectedOption.dosage ?? '',
        {
          shouldDirty: true
        }
      );
      form.setValue(`medications.${index}.route`, selectedOption.route ?? '', {
        shouldDirty: true
      });
      form.setValue(
        `medications.${index}.frequency`,
        selectedOption.frequency ?? '',
        { shouldDirty: true }
      );
      form.setValue(
        `medications.${index}.duration`,
        selectedOption.duration ?? '',
        { shouldDirty: true }
      );
      form.setValue(
        `medications.${index}.specialInstructions`,
        selectedOption.specialInstructions ?? '',
        { shouldDirty: true }
      );
    },
    [form, index, medicineOptions]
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
                      <Select
                        value={field.value ?? ''}
                        onValueChange={(value) => {
                          field.onChange(value);
                          handleMedicineSelect(value);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t(
                              'prescriptionsPage.drugCombobox.placeholder'
                            )}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {medicineOptions.length === 0 ? (
                            <SelectItem value="__no_medicines__" disabled>
                              {t('prescriptionsPage.drugCombobox.noResults')}
                            </SelectItem>
                          ) : (
                            medicineOptions.map((option) => (
                              <SelectItem
                                key={option.drugName}
                                value={option.drugName}
                              >
                                {option.drugName}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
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
