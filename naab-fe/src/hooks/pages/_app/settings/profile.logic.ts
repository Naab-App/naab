import type { ProfileRowAction } from '@/@types/pages/_app/settings/tab-profile/profile-row-action-button';
import type { TFunction } from 'i18next';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';

export type ProfileBackendVersionStatus =
  | 'waiting-for-user'
  | 'loading'
  | 'error'
  | 'ready'
  | 'missing';

export function resolveBackendVersionDisplayValue(
  status: ProfileBackendVersionStatus,
  backendVersion: string | null,
  t: TFunction
) {
  if (status === 'ready' && backendVersion) {
    return backendVersion;
  }

  if (status === 'loading') {
    return t('settings.profile.backendVersionLoading');
  }

  if (status === 'error') {
    return t('settings.profile.backendVersionError');
  }

  return t('settings.profile.backendVersionUnavailable');
}

export function resolveAppVersionsDisplayValue(
  frontendVersion: string,
  backendVersionDisplay: string
) {
  return `${frontendVersion}|${backendVersionDisplay}`;
}

export function resolvePasswordActionLabel(
  isPasswordStatusLoading: boolean,
  hasPassword: boolean,
  t: TFunction
) {
  if (isPasswordStatusLoading) {
    return t('settings.password.checking');
  }

  return hasPassword
    ? t('settings.password.changeAction')
    : t('settings.password.setAction');
}

export function canCopyProfileBackendVersion(
  status: ProfileBackendVersionStatus,
  backendVersion: string | null
) {
  return status === 'ready' && !!backendVersion;
}

export function buildProfileCopyAction(options: {
  label: string;
  onClick: () => void;
  isCopied: boolean;
}): ProfileRowAction {
  return {
    label: options.label,
    onClick: options.onClick,
    variant: options.isCopied ? 'success' : 'outline',
    className: COPY_CONTROL_TRANSITION_CLASSNAME
  };
}

export function formatProfileUserIdDisplay(userId: string) {
  if (!userId) {
    return '...';
  }

  return `${userId.slice(0, 8)}...${userId.slice(-4)}`;
}
