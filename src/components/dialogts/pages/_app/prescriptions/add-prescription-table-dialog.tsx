import { useEffect } from 'react';
import { PillIcon } from '@phosphor-icons/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';

import { api } from '@/api';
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

const addTemplateSchema = z.object({
  drugName: z.string().min(1).max(255),
  dosage: z.string().optional().default(''),
  route: z.string().optional().default(''),
  frequency: z.string().optional().default(''),
  duration: z.string().optional().default(''),
  specialInstructions: z.string().optional().default('')
});

type AddTemplateFormValues = z.infer<typeof addTemplateSchema>;

interface AddPrescriptionTemplateDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddPrescriptionTemplateDialog(
  props: AddPrescriptionTemplateDialogProps
) {
  const { t } = useTranslation();

  const form = useForm<AddTemplateFormValues>({
    resolver: zodResolver(addTemplateSchema) as never,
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
    form.reset({
      drugName: '',
      dosage: '',
      route: '',
      frequency: '',
      duration: '',
      specialInstructions: ''
    });
  }, [props.isOpen, form]);

  const createMutation = api.prescriptionTemplates.hooks.useCreateTemplate({
    onSuccess: () => {
      toast.success(t('prescriptionsPage.toast.created'));
      props.onClose();
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  const isSubmitting = createMutation.isPending;

  const handleSubmit = form.handleSubmit((values) => {
    createMutation.mutate({
      name: values.drugName.trim(),
      medications: [
        {
          drugName: values.drugName.trim(),
          dosage: values.dosage?.trim() || null,
          route: values.route?.trim() || null,
          frequency: values.frequency?.trim() || null,
          duration: values.duration?.trim() || null,
          specialInstructions: values.specialInstructions?.trim() || null,
          sortOrder: 0
        }
      ]
    });
  });

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
      title={t('prescriptionsPage.addDialog.title')}
      icon={PillIcon}
      isLoading={isSubmitting}
      hideFooter
      maxWidth="md:max-w-[500px]"
    >
      <Form
        form={form}
        onSubmit={handleSubmit}
        className="flex flex-col gap-y-4"
      >
        <div className="px-6 flex flex-col gap-y-4">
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
                    disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                  {t(
                    'patientDetail.prescriptions.dialog.specialInstructions'
                  )}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'patientDetail.prescriptions.dialog.specialInstructionsPlaceholder'
                    )}
                    disabled={isSubmitting}
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton layout="dialogAction" disabled={isSubmitting}>
            {t('patientDetail.prescriptions.dialog.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={isSubmitting}
          >
            {t('patientDetail.prescriptions.dialog.save')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
