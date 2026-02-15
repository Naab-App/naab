import { Form } from '@/components/common/form-wrapper';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { ClinicNameInput } from '@/components/pages/_auth/create-clinic/clinic-name-input';
import { PageFooter } from '@/components/pages/_auth/create-clinic/page-footer';
import { PageHeader } from '@/components/pages/_auth/create-clinic/page-header';
import { ProfileCard } from '@/components/pages/_auth/create-clinic/profile-card';
import { useCreateClinic } from '@/hooks/pages/_auth/create-clinic';

export function CreateClinicPage() {
  const createClinic = useCreateClinic();

  return (
    <AuthPageWrapper>
      <PageHeader />
      <ProfileCard createClinic={createClinic} />
      <Form
        form={createClinic.form}
        onSubmit={createClinic.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <ClinicNameInput createClinic={createClinic} />
        <PageFooter createClinic={createClinic} />
      </Form>
    </AuthPageWrapper>
  );
}
