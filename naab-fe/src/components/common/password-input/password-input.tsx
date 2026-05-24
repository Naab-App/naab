import { useState } from 'react';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { Input } from '@/components/ui/input';
import { useDirection } from '@/hooks/common/direction';
import { normalizeTextFieldValue } from '@/utils/common/resolve-text-field-direction';

type PasswordInputProps = Omit<
  React.ComponentProps<typeof Input>,
  'type' | 'prefixIcon' | 'suffixIcon'
>;

export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const direction = useDirection();
  const hasValue = normalizeTextFieldValue(props.value).length > 0;
  const visibilityToggle = hasValue ? (
    <button
      type="button"
      tabIndex={-1}
      className="flex cursor-pointer items-center justify-center text-text-tertiary transition-colors hover:text-text-primary"
      onClick={() => setVisible((value) => !value)}
    >
      {visible ? (
        <EyeSlashIcon className="size-4.5" weight="regular" />
      ) : (
        <EyeIcon className="size-4.5" weight="regular" />
      )}
    </button>
  ) : null;

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      prefixIcon={direction === 'rtl' ? visibilityToggle : undefined}
      suffixIcon={direction === 'rtl' ? undefined : visibilityToggle}
    />
  );
}
