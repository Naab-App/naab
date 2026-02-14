import { useEffect, useRef } from 'react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';

interface OtpInputFieldProps {
  field: {
    value: string;
    name: string;
    onChange: (value: string) => void;
    onBlur: () => void;
  };
  fieldRef: (element: HTMLInputElement | null) => void;
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  otpLength: number;
  onComplete: () => void;
  isVerifying: boolean;
  shouldAutoFocus: boolean;
  otpGroupWidth: 'sm' | 'ninety';
}

export function OtpInputField(props: OtpInputFieldProps) {
  const localRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!props.shouldAutoFocus) {
      return;
    }
    const focusInput = () => {
      const input = localRef.current;
      if (input) {
        input.focus();
      }
    };

    const timeoutId = setTimeout(() => {
      requestAnimationFrame(() => {
        focusInput();
        setTimeout(focusInput, 100);
      });
    }, 50);

    return () => clearTimeout(timeoutId);
  }, [props.shouldAutoFocus]);

  useEffect(() => {
    const handleClick = () => {
      if (!props.isVerifying && localRef.current) {
        localRef.current.focus();
      }
    };
    document.addEventListener('click', handleClick);

    return () => document.removeEventListener('click', handleClick);
  }, [props.isVerifying]);

  return (
    <InputOTP
      ref={(element) => {
        localRef.current = element;
        props.inputRef.current = element;
        props.fieldRef(element);
      }}
      value={props.field.value ?? ''}
      onChange={props.field.onChange}
      onBlur={props.field.onBlur}
      name={props.field.name}
      onComplete={props.onComplete}
      maxLength={props.otpLength}
      autoComplete="one-time-code"
      inputMode="numeric"
      pattern={REGEXP_ONLY_DIGITS}
    >
      <InputOTPGroup width={props.otpGroupWidth}>
        {Array.from({ length: props.otpLength }).map((_, index) => (
          <InputOTPSlot key={index} index={index} size="lg" />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
