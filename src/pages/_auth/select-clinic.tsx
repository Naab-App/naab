import { useHotkey } from '@tanstack/react-hotkeys';
import { SubscriptionAccessOverlay } from '@/components/core/subscription-access-overlay';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { ClinicList } from '@/components/pages/_auth/select-clinic/clinic-list';
import { PageFooter } from '@/components/pages/_auth/select-clinic/page-footer';
import { PageHeader } from '@/components/pages/_auth/select-clinic/page-header';
import { useSelectClinic } from '@/hooks/pages/_auth/select-clinic';
import { useConnectionStore } from '@/stores/connection';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();
  const hasConnectionIssue = useConnectionStore((state) =>
    Boolean(state.issue)
  );

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLAnchorElement
      ) {
        return;
      }
      if (active instanceof HTMLButtonElement) {
        if (
          active.hasAttribute('data-select-clinic-card') &&
          selectClinic.canSubmitWithEnter
        ) {
          event.preventDefault();
          void selectClinic.handleContinue();
        }

        return;
      }

      event.preventDefault();
      void selectClinic.handleContinue();
    },
    {
      enabled:
        selectClinic.canSubmitWithEnter &&
        !selectClinic.subscriptionBlockerReason,
      ignoreInputs: false
    }
  );

  if (selectClinic.subscriptionBlockerReason && !hasConnectionIssue) {
    return (
      <SubscriptionAccessOverlay
        reason={selectClinic.subscriptionBlockerReason}
      />
    );
  }

  return (
    <AuthPageWrapper>
      <PageHeader />
      <ClinicList selectClinic={selectClinic} />
      <PageFooter selectClinic={selectClinic} />
    </AuthPageWrapper>
  );
}
