import { useHotkey } from '@tanstack/react-hotkeys';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { ClinicList } from '@/components/pages/_auth/select-clinic/clinic-list';
import { PageFooter } from '@/components/pages/_auth/select-clinic/page-footer';
import { PageHeader } from '@/components/pages/_auth/select-clinic/page-header';
import { useSelectClinic } from '@/hooks/pages/_auth/select-clinic';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      const active = document.activeElement;
      if (
        active instanceof HTMLButtonElement ||
        active instanceof HTMLInputElement ||
        active instanceof HTMLAnchorElement
      ) {
        return;
      }

      event.preventDefault();
      selectClinic.handleContinue();
    },
    {
      enabled: selectClinic.canContinue,
      ignoreInputs: false
    }
  );

  return (
    <AuthPageWrapper>
      <PageHeader />
      <ClinicList selectClinic={selectClinic} />
      <PageFooter selectClinic={selectClinic} />
    </AuthPageWrapper>
  );
}
