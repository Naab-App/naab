import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { PillIcon } from '@phosphor-icons/react';
import { ERROR_CODES } from '@shared/errors';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import { useMutation } from 'convex/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { useConvexActiveClinic } from '@/hooks/common/convex-medicines';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

function createMedicineSchema(t: (key: string) => string) {
  return z.object({
    drugName: z
      .string()
      .trim()
      .min(1, {
        message: t('medicinesPage.addDialog.validation.drugNameRequired')
      })
      .max(255, {
        message: t('medicinesPage.addDialog.validation.drugNameMax')
      }),
    dosage: z.string().optional().default(''),
    route: z.string().optional().default(''),
    frequency: z.string().optional().default(''),
    duration: z.string().optional().default(''),
    specialInstructions: z.string().optional().default('')
  });
}

type MedicineFormValues = z.infer<ReturnType<typeof createMedicineSchema>>;

export interface MedicineDialogTarget {
  id: string;
  name: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
}

interface MedicineDialogProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: MedicineDialogTarget | null;
}

export function MedicineDialog(props: MedicineDialogProps) {
  const { t } = useTranslation();
  const isEditMode = !!props.medicine;
  const convexActiveClinic = useConvexActiveClinic();
  const createMedicine = useMutation(convexApi.medicines.create);
  const updateMedicine = useMutation(convexApi.medicines.update);

  const form = useForm<MedicineFormValues>({
    resolver: zodResolver(createMedicineSchema(t)) as never,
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
    if (!convexActiveClinic.activeClinicId) {
      return;
    }

    const payload = {
      clinicId: convexActiveClinic.activeClinicId,
      drugName: values.drugName.trim(),
      dosage: values.dosage?.trim() || null,
      route: values.route?.trim() || null,
      frequency: values.frequency?.trim() || null,
      duration: values.duration?.trim() || null,
      specialInstructions: values.specialInstructions?.trim() || null
    };

    try {
      if (isEditMode && props.medicine) {
        await updateMedicine({
          ...payload,
          medicineId: props.medicine.id
        });
        toast.success(t('medicinesPage.toast.updated'));
      } else {
        await createMedicine(payload);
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
            disabled={
              form.formState.isSubmitting || !convexActiveClinic.activeClinicId
            }
          >
            {isEditMode ? t('common.save') : t('common.create')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
