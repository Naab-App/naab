import { useEffect } from 'react';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { ClinicList } from '@/components/pages/_auth/select-clinic/clinic-list';
import { PageFooter } from '@/components/pages/_auth/select-clinic/page-footer';
import { PageHeader } from '@/components/pages/_auth/select-clinic/page-header';
import { useSelectClinic } from '@/hooks/pages/_auth/select-clinic';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') {
        return;
      }

      const active = document.activeElement;
      if (
        active instanceof HTMLButtonElement ||
        active instanceof HTMLInputElement ||
        active instanceof HTMLAnchorElement
      ) {
        return;
      }

      if (selectClinic.canContinue) {
        event.preventDefault();
        selectClinic.handleContinue();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectClinic.canContinue, selectClinic.handleContinue]);

  return (
    <AuthPageWrapper>
      <PageHeader />
      <ClinicList selectClinic={selectClinic} />
      <PageFooter selectClinic={selectClinic} />
    </AuthPageWrapper>
  );
}
