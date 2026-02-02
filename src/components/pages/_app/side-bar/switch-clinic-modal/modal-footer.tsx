import { PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import type { SwitchClinicModalHook } from '@/hooks/pages/_app/side-bar/switch-clinic-modal';

interface ModalFooterProps {
  switchClinicModal: SwitchClinicModalHook;
}

export function ModalFooter(props: ModalFooterProps) {
  const { t } = useTranslation();

  return (
    <DialogFooter className="sm:justify-stretch px-6 py-5 flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        className="font-medium w-full"
        size="xl"
        onClick={props.switchClinicModal.handleCreateClinic}
        prefixIcon={PlusIcon}
      >
        {t('switchClinic.modal.createButton')}
      </Button>
      <Button
        type="button"
        variant="primary"
        className="font-medium w-full"
        size="xl"
        disabled={!props.switchClinicModal.canSwitch}
        loading={props.switchClinicModal.isSwitching}
        onClick={props.switchClinicModal.handleSwitch}
      >
        {t('switchClinic.modal.switchButton')}
      </Button>
    </DialogFooter>
  );
}
