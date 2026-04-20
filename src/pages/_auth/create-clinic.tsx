import { Form } from '@/components/common/form-wrapper';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import {
  ClinicNameInput,
  PageFooter,
  PageHeader,
  ProfileCard
} from '@/components/pages/_auth/create-clinic';
import { useCreateClinic } from '@/hooks/pages/_auth/create-clinic';

export function CreateClinicPage() {
  const createClinic = useCreateClinic();

  return (
    <AuthPageWrapper>
      {' '}
      <PageHeader /> <ProfileCard createClinic={createClinic} />{' '}
      <Form
        form={createClinic.form}
        onSubmit={createClinic.onSubmit}
        className="flex flex-col gap-y-4"
      >
        {' '}
        <ClinicNameInput createClinic={createClinic} />{' '}
        <PageFooter createClinic={createClinic} />{' '}
      </Form>{' '}
    </AuthPageWrapper>
  );
}
