import type { EnterPinFormSchema } from '@/schemas/pages/_auth/enter-pin';

import { Form } from '@/components/common/form';
import { AuthPageWrapper } from '@/components/pages/_auth';
import {
  PageFooter,
  PageHeader,
  PinInput
} from '@/components/pages/_auth/enter-pin';
import { useEnterPin } from '@/hooks/pages/_auth';

export function EnterPinPage() {
  const enterPin = useEnterPin();
  return (
    <AuthPageWrapper>
      <PageHeader />
      <Form<EnterPinFormSchema>
        form={enterPin.form}
        onSubmit={enterPin.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <PinInput enterPin={enterPin} />
        <PageFooter enterPin={enterPin} />
      </Form>
    </AuthPageWrapper>
  );
}
