import { BookmarkSimpleIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface SessionReplayAddBookmarkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: { title: string; description: string }) => void;
  isSubmitting: boolean;
}

export function SessionReplayAddBookmarkDialog(
  props: SessionReplayAddBookmarkDialogProps
) {
  const { open, onOpenChange, onSubmit, isSubmitting } = props;
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (open) {
      setTitle('');
      setDescription('');
    }
  }, [open]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      return;
    }
    onSubmit({ title: trimmed, description: description.trim() });
  };

  const submitBookmark = () => {
    const trimmed = title.trim();
    if (!trimmed || isSubmitting) {
      return;
    }
    onSubmit({ title: trimmed, description: description.trim() });
  };

  return (
    <DialogWrapper
      open={open}
      onOpenChange={onOpenChange}
      title={t('admin.replays.bookmarks.addTitle')}
      icon={BookmarkSimpleIcon}
      isLoading={isSubmitting}
      hideFooter
      maxWidth="max-w-md"
      onEnterSubmit={submitBookmark}
      isEnterDisabled={() => isSubmitting || !title.trim()}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="grid gap-4 px-6">
          <div className="grid gap-2">
            <Label htmlFor="replay-bookmark-title">
              {t('admin.replays.bookmarks.titleField')}
            </Label>
            <Input
              id="replay-bookmark-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('admin.replays.bookmarks.titlePlaceholder')}
              autoComplete="off"
              maxLength={255}
              disabled={isSubmitting}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="replay-bookmark-description">
              {t('admin.replays.bookmarks.descriptionField')}
            </Label>
            <Textarea
              id="replay-bookmark-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('admin.replays.bookmarks.descriptionPlaceholder')}
              rows={3}
              maxLength={2000}
              disabled={isSubmitting}
              className="min-h-[5rem] resize-y"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogCancelButton layout="dialogAction" disabled={isSubmitting}>
            {t('admin.replays.bookmarks.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={isSubmitting || !title.trim()}
          >
            {t('admin.replays.bookmarks.save')}
          </Button>
        </DialogFooter>
      </form>
    </DialogWrapper>
  );
}
