import type { SelectClinicFormSchema } from '@/schemas/pages/_auth/select-clinic';

import { Form } from '@/components/common/form';
import {
  ClinicSelectionList,
  PageFooter,
  PageHeader
} from '@/components/pages/_auth/select-clinic';
import { useSelectClinic } from '@/hooks/pages/_auth';

export function SelectClinicPage() {
  const selectClinic = useSelectClinic();

  return (
    <Form<SelectClinicFormSchema>
      form={selectClinic.form}
      onSubmit={selectClinic.onSubmit}
      className="flex flex-col gap-y-8"
    >
      <PageHeader />
      <ClinicSelectionList selectClinic={selectClinic} />
      <PageFooter selectClinic={selectClinic} />
    </Form>
  );
}
