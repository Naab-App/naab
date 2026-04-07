import { type KeyboardEvent, useState } from 'react';
import { VideoCameraIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface SessionRecordingDialogProps {
  open: boolean;
  isLoading?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (title: string, description: string) => Promise<void> | void;
}

export function SessionRecordingDialog(props: SessionRecordingDialogProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const shouldAutoFocus = canAutoFocus();

  const handleConfirm = async () => {
    if (!title.trim() || props.isLoading) return;

    try {
      await props.onSubmit(title.trim(), description.trim());
      setTitle('');
      setDescription('');
    } catch {
      void 0;
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && props.isLoading) {
      return;
    }

    if (!open) {
      setTitle('');
      setDescription('');
    }
    props.onOpenChange(open);
  };

  const handleDescriptionKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleConfirm();
    }
  };

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={handleOpenChange}
      title={t('sessionRecording.dialog.title')}
      icon={VideoCameraIcon}
      isLoading={props.isLoading}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('sessionRecording.dialog.submit')}
      onConfirm={handleConfirm}
      confirmDisabled={!title.trim() || props.isLoading}
      onEnterSubmit={handleConfirm}
      isEnterDisabled={() => !title.trim() || !!props.isLoading}
    >
      <div className="grid gap-5 px-6">
        <div className="grid gap-2">
          <Label htmlFor="session-recording-title">
            {t('sessionRecording.dialog.titleField')}
          </Label>
          <Input
            id="session-recording-title"
            autoFocus={shouldAutoFocus}
            placeholder={t('sessionRecording.dialog.titlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="session-recording-description">
            {t('sessionRecording.dialog.descriptionField')}
          </Label>
          <Textarea
            id="session-recording-description"
            placeholder={t('sessionRecording.dialog.descriptionPlaceholder')}
            className="min-h-[100px] resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={handleDescriptionKeyDown}
          />
        </div>
      </div>
    </DialogWrapper>
  );
}
