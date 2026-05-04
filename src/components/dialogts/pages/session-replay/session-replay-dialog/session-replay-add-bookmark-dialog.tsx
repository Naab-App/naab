import { type FormEvent, useEffect, useState } from 'react';
import { BookmarkSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DialogWrapper,
  useDialogWrapperFormId
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface SessionReplayAddBookmarkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: { title: string; description: string }) => void;
  isSubmitting: boolean;
}

function SessionReplayAddBookmarkFormFields(props: {
  title: string;
  setTitle: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  isSubmitting: boolean;
  onSubmit: SessionReplayAddBookmarkDialogProps['onSubmit'];
}) {
  const dialogWrapperFormId = useDialogWrapperFormId();
  const { t } = useTranslation();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = props.title.trim();
    if (!trimmed) {
      return;
    }
    props.onSubmit({ title: trimmed, description: props.description.trim() });
  };

  return (
    <form
      id={dialogWrapperFormId}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
    >
      <div className="grid gap-4 px-6">
        <div className="grid gap-2">
          <Label htmlFor="replay-bookmark-title">
            {t('admin.replays.bookmarks.titleField')}
          </Label>
          <Input
            id="replay-bookmark-title"
            value={props.title}
            onChange={(e) => props.setTitle(e.target.value)}
            placeholder={t('admin.replays.bookmarks.titlePlaceholder')}
            autoComplete="off"
            maxLength={255}
            disabled={props.isSubmitting}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="replay-bookmark-description">
            {t('admin.replays.bookmarks.descriptionField')}
          </Label>
          <Textarea
            id="replay-bookmark-description"
            value={props.description}
            onChange={(e) => props.setDescription(e.target.value)}
            placeholder={t('admin.replays.bookmarks.descriptionPlaceholder')}
            rows={3}
            maxLength={2000}
            disabled={props.isSubmitting}
            className="min-h-[5rem] resize-y"
          />
        </div>
      </div>
    </form>
  );
}

export function SessionReplayAddBookmarkDialog(
  props: SessionReplayAddBookmarkDialogProps
) {
  const { open, onOpenChange, isSubmitting } = props;
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (open) {
      setTitle('');
      setDescription('');
    }
  }, [open]);

  return (
    <DialogWrapper
      open={open}
      onOpenChange={onOpenChange}
      title={t('admin.replays.bookmarks.addTitle')}
      icon={BookmarkSimpleIcon}
      isLoading={isSubmitting}
      maxWidth="max-w-md"
      cancelLabel={t('admin.replays.bookmarks.cancel')}
      confirmLabel={t('admin.replays.bookmarks.save')}
      confirmType="submit"
      confirmDisabled={isSubmitting || !title.trim()}
    >
      <SessionReplayAddBookmarkFormFields
        title={title}
        setTitle={setTitle}
        description={description}
        setDescription={setDescription}
        isSubmitting={isSubmitting}
        onSubmit={props.onSubmit}
      />
    </DialogWrapper>
  );
}
