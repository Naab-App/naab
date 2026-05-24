import { TruncateText } from '@/components/common/truncate-text';
import { useContactPhoneValue } from '@/hooks/pages/_app/patient-detail/tab-patient-information/contact-phone-value';
import { cn } from '@/utils/common/cn';

const itemValueClassName = 'max-w-full text-sm min-w-0';

interface ContactPhoneValueProps {
  dialRaw: string;
  displayValue: string;
}

export function ContactPhoneValue(props: ContactPhoneValueProps) {
  const contactPhoneValue = useContactPhoneValue({ dialRaw: props.dialRaw });

  return (
    <TruncateText
      as="button"
      type="button"
      dir="ltr"
      className={cn(
        itemValueClassName,
        'text-primary hover:underline',
        'font-inherit bg-transparent border-0 p-0 cursor-pointer'
      )}
      onPointerDown={contactPhoneValue.handlePointerDown}
      onPointerCancel={contactPhoneValue.handlePointerCancel}
      onClick={contactPhoneValue.handleClick}
    >
      {props.displayValue}
    </TruncateText>
  );
}
