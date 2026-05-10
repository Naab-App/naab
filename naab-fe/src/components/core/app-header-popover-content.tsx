import { AppHeaderProfileMenuContent } from '@/components/core/app-header-profile-menu-content';
import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';

interface AppHeaderPopoverContentProps {
  activePanelId: string | null;
  userName: string;
  userEmail: string;
  userImage: string | null;
  onSettings: () => void;
  onSwitchClinic: () => void;
  onSignOut: () => void;
}

export function AppHeaderPopoverContent(props: AppHeaderPopoverContentProps) {
  if (!props.activePanelId) {
    return null;
  }

  return (
    <div className="absolute end-0 top-full z-50 mt-0 max-h-[min(620px,calc(100dvh-4rem))] overflow-hidden rounded-b-lg border border-border-default bg-background-base shadow-xl">
      {props.activePanelId === 'notifications' ? (
        <div className="w-[min(350px,calc(100vw-1rem))]">
          <NotificationsContent />
        </div>
      ) : null}
      {props.activePanelId === 'profile' ? (
        <div className="w-72 min-w-72 max-w-72">
          <AppHeaderProfileMenuContent
            userName={props.userName}
            userEmail={props.userEmail}
            userImage={props.userImage}
            onSettings={props.onSettings}
            onSwitchClinic={props.onSwitchClinic}
            onSignOut={props.onSignOut}
          />
        </div>
      ) : null}
    </div>
  );
}
