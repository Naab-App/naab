import { useEffect } from 'react';
import { api } from '@/api';
import { zodResolver } from '@hookform/resolvers/zod';
import { PillIcon } from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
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
import { handleApiError } from '@/utils/common/handle-api-error';

function createAddTemplateSchema(t: (key: string) => string) {
  return z.object({
    drugName: z
      .string()
      .trim()
      .min(1, {
        message: t('prescriptionsPage.addDialog.validation.drugNameRequired')
      })
      .max(255, {
        message: t('prescriptionsPage.addDialog.validation.drugNameMax')
      }),
    dosage: z.string().optional().default(''),
    route: z.string().optional().default(''),
    frequency: z.string().optional().default(''),
    duration: z.string().optional().default(''),
    specialInstructions: z.string().optional().default('')
  });
}

type AddTemplateFormValues = z.infer<
  ReturnType<typeof createAddTemplateSchema>
>;

interface EditData {
  id: string;
  name: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
}

interface AddPrescriptionTemplateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  editData?: EditData | null;
}

export function AddPrescriptionTemplateDialog(
  props: AddPrescriptionTemplateDialogProps
) {
  const { t } = useTranslation();
  const isEditMode = !!props.editData;

  const form = useForm<AddTemplateFormValues>({
    resolver: zodResolver(createAddTemplateSchema(t)) as never,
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

    if (props.editData) {
      form.reset({
        drugName: props.editData.name,
        dosage: props.editData.dosage ?? '',
        route: props.editData.route ?? '',
        frequency: props.editData.frequency ?? '',
        duration: props.editData.duration ?? '',
        specialInstructions: props.editData.specialInstructions ?? ''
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
  }, [props.isOpen, props.editData, form]);

  const createMutation = api.prescriptionTemplates.hooks.useCreateTemplate({
    onSuccess: () => {
      toast.success(t('prescriptionsPage.toast.created'));
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  const updateMutation = api.prescriptionTemplates.hooks.useUpdateTemplate({
    onSuccess: () => {
      toast.success(t('prescriptionsPage.toast.updated'));
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  const handleSubmit = form.handleSubmit((values) => {
    props.onClose();

    const medications = [
      {
        drugName: values.drugName.trim(),
        dosage: values.dosage?.trim() || null,
        route: values.route?.trim() || null,
        frequency: values.frequency?.trim() || null,
        duration: values.duration?.trim() || null,
        specialInstructions: values.specialInstructions?.trim() || null,
        sortOrder: 0
      }
    ];

    if (isEditMode && props.editData) {
      updateMutation.mutate({
        templateId: props.editData.id,
        body: {
          name: values.drugName.trim(),
          medications
        }
      });
    } else {
      createMutation.mutate({
        name: values.drugName.trim(),
        medications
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
          ? t('prescriptionsPage.editDialog.title')
          : t('prescriptionsPage.addDialog.title')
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
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton layout="dialogAction">
            {t('patientDetail.prescriptions.dialog.cancel')}
          </DialogCancelButton>
          <Button type="submit" variant="primary" layout="dialogAction">
            {isEditMode ? t('common.save') : t('common.create')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
