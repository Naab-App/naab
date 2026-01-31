import { useEffect } from 'react';

import { AuthPageWrapper } from '@/components/pages/_auth';
import {
  ClinicList,
  PageFooter,
  PageHeader
} from '@/components/pages/_auth/select-clinic';
import { useSelectClinic } from '@/hooks/pages/_auth';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && selectClinic.canContinue) {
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
