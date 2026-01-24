import { AuthPageWrapper } from '@/components/pages/_auth';
import {
  ClinicList,
  PageFooter,
  PageHeader,
  PendingInvitations
} from '@/components/pages/_auth/select-clinic';
import { useSelectClinic } from '@/hooks/pages/_auth';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();

  return (
    <AuthPageWrapper>
      <PageHeader />
      <PendingInvitations selectClinic={selectClinic} />
      <ClinicList selectClinic={selectClinic} />
      <PageFooter selectClinic={selectClinic} />
    </AuthPageWrapper>
  );
}
