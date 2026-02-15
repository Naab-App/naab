import { CalendarPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { DialogStackWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-stack-wrapper';
import { PatientPicker } from '@/components/dialogts/pages/_app/patient-detail/patient-picker';
import { DialogStack } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack';
import { DialogStackBody } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-body';
import { DialogStackOverlay } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-overlay';
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle
} from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { LimitedButton } from '@/components/common/limited-button';
import { TruncateText } from '@/components/common/truncate-text';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { CreateVisitDialogHook } from '@/hooks/pages/_app/patient-detail/create-visit-dialog';
import { cn } from '@/utils/common/cn';

interface CreateVisitDialogProps {
  createVisitDialog: CreateVisitDialogHook;
}

function CreateVisitFormContent(props: {
  createVisitDialog: CreateVisitDialogHook;
}) {
  const { t } = useTranslation();
  const { createVisitDialog } = props;

  return (
    <div className="flex flex-col gap-4 p-4">
      {!createVisitDialog.isPatientContext && (
        <FormField
          control={createVisitDialog.form.control as never}
          name="patientId"
          render={() => (
            <FormItem>
              <FormLabel required>
                {t(
                  'patientDetail.createVisitDialog.patientLabel',
                  'Patient'
                )}
              </FormLabel>
              <FormControl>
                <PatientPicker createVisitDialog={createVisitDialog} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  );
}

export function CreateVisitDialog(props: CreateVisitDialogProps) {
  const { t } = useTranslation();
  const { createVisitDialog } = props;
  const { isMobile } = useBreakpoint();

  const handleCloseDialog = () => {
    createVisitDialog.closeDialog();
  };

  const selectedPatientId = createVisitDialog.form.watch('patientId');
  const isCreateDisabled = !selectedPatientId || createVisitDialog.isSubmitting;

  const title = t(
    createVisitDialog.isEditMode
      ? 'patientDetail.createVisitDialog.editTitle'
      : 'patientDetail.createVisitDialog.title',
    createVisitDialog.isEditMode ? 'Edit Visit' : 'New Visit'
  );
  const cancelLabel = t(
    'patientDetail.createVisitDialog.cancelButton',
    'Cancel'
  );
  const submitLabel = t(
    createVisitDialog.isEditMode
      ? 'patientDetail.createVisitDialog.updateButton'
      : 'patientDetail.createVisitDialog.createButton',
    createVisitDialog.isEditMode ? 'Update' : 'Create'
  );

  if (isMobile) {
    return (
      <Form form={createVisitDialog.form} onSubmit={(e) => e.preventDefault()}>
        <Drawer
          open={createVisitDialog.isOpen}
          onOpenChange={(open) => {
            if (!open) {
              handleCloseDialog();
            }
          }}
        >
          <DrawerContent
            side="bottom"
            className={cn(
              'max-h-[95dvh] flex flex-col gap-0 p-0',
              createVisitDialog.isSubmitting && 'pointer-events-none'
            )}
          >
            <DrawerHeader className="flex flex-row items-center gap-2 px-6 pt-4 pb-3 border-b border-border-subtle shrink-0">
              <div className="rounded-xl bg-background-base p-2 border">
                <CalendarPlusIcon size={24} weight="regular" />
              </div>
              <DrawerTitle className="flex-1 text-start">
                <TruncateText>{title}</TruncateText>
              </DrawerTitle>
            </DrawerHeader>
            <div className="flex-1 overflow-y-auto">
              <CreateVisitFormContent createVisitDialog={createVisitDialog} />
            </div>
            <DrawerFooter className="flex-row gap-2 px-6 py-5 border-t border-border-subtle shrink-0">
              <Button
                type="button"
                variant="outline"
                layout="dialogAction"
                className="flex-1"
                disabled={createVisitDialog.isSubmitting}
                onClick={handleCloseDialog}
              >
                {cancelLabel}
              </Button>
              <LimitedButton
                type="button"
                variant="primary"
                layout="dialogAction"
                className="flex-1"
                disabled={isCreateDisabled}
                disabledReason={null}
                onClick={() => createVisitDialog.onSubmit?.()}
              >
                {submitLabel}
              </LimitedButton>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </Form>
    );
  }

  return (
    <Form form={createVisitDialog.form} onSubmit={(e) => e.preventDefault()}>
      <DialogStack
        open={createVisitDialog.isOpen}
        onOpenChange={(open) => {
          if (!open && createVisitDialog.isOpen) {
            handleCloseDialog();
          }
        }}
        clickable
      >
        <DialogStackOverlay />
        <DialogStackBody>
          <DialogStackWrapper
            index={0}
            title={title}
            icon={CalendarPlusIcon}
            showBackButton
            backLabel={cancelLabel}
            onBack={handleCloseDialog}
            nextLabel={submitLabel}
            nextDisabled={isCreateDisabled}
            onNext={() => createVisitDialog.onSubmit?.()}
          >
            <CreateVisitFormContent createVisitDialog={createVisitDialog} />
          </DialogStackWrapper>
        </DialogStackBody>
      </DialogStack>
    </Form>
  );
}
