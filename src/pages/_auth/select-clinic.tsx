import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import {
  ClinicList,
  PageFooter,
  PageHeader
} from '@/components/pages/_auth/select-clinic';
import { useSelectClinic } from '@/hooks/pages/_auth/select-clinic';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();

  return (
    <AuthPageWrapper>
      {' '}
      <PageHeader /> <ClinicList selectClinic={selectClinic} />{' '}
      <PageFooter selectClinic={selectClinic} />{' '}
    </AuthPageWrapper>
  );
}
