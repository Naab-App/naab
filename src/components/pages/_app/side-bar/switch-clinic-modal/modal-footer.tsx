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
    <DialogFooter className="sm:justify-stretch px-6 pb-6">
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
