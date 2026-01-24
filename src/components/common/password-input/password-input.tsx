import { useState } from 'react';

import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';

import { Input } from '@/components/ui/input';
import { cn } from '@/utils/common';

type InputProps = React.ComponentProps<typeof Input>;

interface PasswordInputProps
  extends Omit<InputProps, 'type' | 'prefixIcon' | 'suffixIcon'> {}

export function PasswordInput(props: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const hasValue = !!props.value;
  const isRtl = document.documentElement.dir === 'rtl';

  const toggleVisibility = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowPassword((prev) => !prev);
  };

  const eyeIcon = hasValue ? (
    <button
      type="button"
      onClick={toggleVisibility}
      className="flex items-center justify-center text-text-tertiary hover:text-text-primary transition-colors cursor-pointer"
      tabIndex={-1}
    >
      {showPassword ? (
        <EyeSlashIcon className="size-4.5" weight="regular" />
      ) : (
        <EyeIcon className="size-4.5" weight="regular" />
      )}
    </button>
  ) : undefined;

  return (
    <Input
      {...props}
      type={showPassword ? 'text' : 'password'}
      className={cn('[&_input]:password-input-hide-reveal', props.className)}
      prefixIcon={isRtl ? eyeIcon : undefined}
      suffixIcon={isRtl ? undefined : eyeIcon}
    />
  );
}
