import { ClinicList } from '@/components/dialogts/pages/_app/side-bar/switch-clinic-modal/clinic-list';
import { ModalFooter } from '@/components/dialogts/pages/_app/side-bar/switch-clinic-modal/modal-footer';
import { ModalHeader } from '@/components/dialogts/pages/_app/side-bar/switch-clinic-modal/modal-header';
import { ModalLoadingState } from '@/components/dialogts/pages/_app/side-bar/switch-clinic-modal/modal-loading-state';
import { Dialog, DialogContent } from '@/components/dialogts/ui/dialog';
import type { SwitchClinicModalHook } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';

interface SwitchClinicModalProps {
  switchClinicModal: SwitchClinicModalHook;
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
            <ModalFooter switchClinicModal={props.switchClinicModal} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
