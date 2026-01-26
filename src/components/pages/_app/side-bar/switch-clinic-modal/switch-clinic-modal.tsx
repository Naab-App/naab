import { SpinnerIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { ClinicList } from './clinic-list';
import { ModalFooter } from './modal-footer';
import { ModalHeader } from './modal-header';
import { PendingInvitationsList } from './pending-invitations-list';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import type { SwitchClinicModalHook } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';

interface SwitchClinicModalProps {
  switchClinicModal: SwitchClinicModalHook;
}

function ModalLoadingState() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <SpinnerIcon className="size-8 animate-spin text-text-secondary" />
      <p className="text-sm text-text-tertiary">
        {t('commandPalette.loading')}
      </p>
    </div>
  );
}

export function SwitchClinicModal(props: SwitchClinicModalProps) {
  return (
    <Dialog
      open={props.switchClinicModal.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.switchClinicModal.closeModal();
        }
      }}
    >
      <DialogContent className="sm:max-w-[500px] flex flex-col gap-y-8 p-0 overflow-hidden">
        <ModalHeader />
        {props.switchClinicModal.isInitialLoading ? (
          <ModalLoadingState />
        ) : (
          <>
            <ClinicList switchClinicModal={props.switchClinicModal} />
            <PendingInvitationsList
              switchClinicModal={props.switchClinicModal}
            />
            <ModalFooter switchClinicModal={props.switchClinicModal} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
