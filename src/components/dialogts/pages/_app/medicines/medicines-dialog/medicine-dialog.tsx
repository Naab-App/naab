import { useEffect } from 'react';
import type { Medicine } from '@/lib/convex/data/medicines';
import { medicines as medicinesApi } from '@/lib/convex/data/medicines';
import { handleConvexError } from '@/lib/errors';
import { ERROR_CODES } from '@/lib/errors';
import {
  type MedicineFormValues,
  createMedicineFormSchema
} from '@/schemas/pages/_app/medicines/medicine-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { PillIcon } from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Form } from '@/components/common/form-wrapper';
import {
  DialogCancelButton,
  DialogFooter,
  DialogWrapper
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

export type MedicineDialogTarget = Medicine;

interface MedicineDialogProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: MedicineDialogTarget | null;
}

export function MedicineDialog(props: MedicineDialogProps) {
  const { t } = useTranslation();
  const isEditMode = !!props.medicine;
  const createMedicine = medicinesApi.useCreateMedicine();
  const updateMedicine = medicinesApi.useUpdateMedicine();

  const form = useForm<MedicineFormValues>({
    resolver: zodResolver(createMedicineFormSchema(t)) as never,
    defaultValues: {
      drugName: '',
      dosage: '',
      route: '',
      frequency: '',
      duration: '',
      specialInstructions: ''
    }
  });

  useEffect(() => {
    if (!props.isOpen) return;

    if (props.medicine) {
      form.reset({
        drugName: props.medicine.name,
        dosage: props.medicine.dosage ?? '',
        route: props.medicine.route ?? '',
        frequency: props.medicine.frequency ?? '',
        duration: props.medicine.duration ?? '',
        specialInstructions: props.medicine.specialInstructions ?? ''
      });
    } else {
      form.reset({
        drugName: '',
        dosage: '',
        route: '',
        frequency: '',
        duration: '',
        specialInstructions: ''
      });
    }
  }, [props.isOpen, props.medicine, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const payload = {
      drugName: values.drugName.trim(),
      dosage: values.dosage?.trim() || null,
      route: values.route?.trim() || null,
      frequency: values.frequency?.trim() || null,
      duration: values.duration?.trim() || null,
      specialInstructions: values.specialInstructions?.trim() || null
    };

    try {
      if (isEditMode && props.medicine) {
        await updateMedicine.mutateAsync({
          medicineId: props.medicine.id,
          body: payload
        });
        toast.success(t('medicinesPage.toast.updated'));
      } else {
        await createMedicine.mutateAsync(payload);
        toast.success(t('medicinesPage.toast.created'));
      }

      props.onClose();
    } catch (error) {
      handleConvexError(error, {
        form,
        fieldOverrides: {
          [ERROR_CODES.MEDICINE_TEMPLATE_MEDICATIONS_REQUIRED]: 'drugName',
          [ERROR_CODES.MEDICINE_TEMPLATE_NAME_REQUIRED]: 'drugName'
        }
      });
    }
  });

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
      title={
        isEditMode
          ? t('medicinesPage.editDialog.title')
          : t('medicinesPage.addDialog.title')
      }
      icon={PillIcon}
      hideFooter
      maxWidth="md:max-w-[500px]"
    >
      <Form
        form={form}
        onSubmit={handleSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={form.control}
            name="drugName"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('patientDetail.prescriptions.dialog.drugName')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'patientDetail.prescriptions.dialog.drugNamePlaceholder'
                    )}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="dosage"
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
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="route"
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
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="frequency"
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
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="duration"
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
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="specialInstructions"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patientDetail.prescriptions.dialog.specialInstructions')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'patientDetail.prescriptions.dialog.specialInstructionsPlaceholder'
                    )}
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <DialogCancelButton layout="grow">
            {t('patientDetail.prescriptions.dialog.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="grow"
            disabled={form.formState.isSubmitting}
          >
            {isEditMode ? t('common.save') : t('common.create')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
