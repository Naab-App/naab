import type { CreateClinicFormSchema } from '@/schemas/pages/_auth/create-clinic';

import { Form } from '@/components/common';
import { AuthPageWrapper } from '@/components/pages/_auth';
import {
  ClinicNameInput,
  PageFooter,
  PageHeader,
  ProfileCard
} from '@/components/pages/_auth/create-clinic';
import { useCreateClinic } from '@/hooks/pages/_auth';

export function CreateClinicPage() {
  const createClinic = useCreateClinic();

  return (
    <AuthPageWrapper>
      <PageHeader />
      <ProfileCard createClinic={createClinic} />
      <Form<CreateClinicFormSchema>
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
