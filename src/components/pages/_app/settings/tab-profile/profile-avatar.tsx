import { PencilSimpleIcon, UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';

interface ProfileAvatarProps {
  image: string | null;
  name: string;
  onChangePhoto?: () => void;
}

interface ProfileAvatarComponentProps {
  props: ProfileAvatarProps;
}

export function ProfileAvatar(props: ProfileAvatarComponentProps) {
  const avatarProps = props.props;
  const { t } = useTranslation();

  const initials = avatarProps.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex items-center gap-x-4 py-4 border-b border-border-default">
      <div className="relative">
        {avatarProps.image ? (
          <img
            src={avatarProps.image}
            alt={avatarProps.name}
            className="size-16 rounded-full object-cover"
          />
        ) : (
          <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center">
            {initials ? (
              <span className="text-xl font-semibold text-primary">
                {initials}
              </span>
            ) : (
              <UserIcon className="size-8 text-primary" weight="duotone" />
            )}
          </div>
        )}
        {avatarProps.onChangePhoto && (
          <button
            type="button"
            onClick={avatarProps.onChangePhoto}
            className="absolute -bottom-1 -end-1 size-6 rounded-full bg-background-base border border-border-default flex items-center justify-center hover:bg-background-surface transition-colors"
          >
            <PencilSimpleIcon className="size-3.5 text-text-secondary" />
          </button>
        )}
      </div>
      <div className="flex flex-col">
        <span className="text-base font-medium text-text-primary">
          {avatarProps.name || t('settings.profile.noName')}
        </span>
        <Button
          variant="link"
          size="link"
          className="text-primary text-sm p-0 h-auto"
          onClick={avatarProps.onChangePhoto}
          disabled={!avatarProps.onChangePhoto}
        >
          {t('settings.profile.changePhoto')}
        </Button>
      </div>
    </div>
  );
}
