'use client';

import { forwardRef, useCallback, useMemo, useRef } from 'react';
import { ChecksIcon, InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { PasswordInput } from '@/components/common/password-input/password-input';
import {
  type PasswordStrengthRuleId,
  getPasswordStrengthState
} from '@/components/common/password-input/password-strength';
import { assignRef } from '@/utils/common/assign-ref';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';
import { shouldSkipInputContainerFocus } from '@/utils/common/input-adornment';

type PasswordInputProps = React.ComponentProps<typeof PasswordInput>;

export type PasswordInputWithStrengthProps = PasswordInputProps & {
  'data-invalid'?: boolean | 'true' | 'false';
};

const RULE_ORDER: PasswordStrengthRuleId[] = [
  'minLength',
  'numbers',
  'specialSymbols'
];

const RULE_I18N_KEY: Record<PasswordStrengthRuleId, string> = {
  minLength: 'common.passwordStrength.minLength',
  numbers: 'common.passwordStrength.numbers',
  specialSymbols: 'common.passwordStrength.specialSymbols'
};

export const PasswordInputWithStrength = forwardRef<
  HTMLInputElement,
  PasswordInputWithStrengthProps
>(function PasswordInputWithStrength(props, ref) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      assignRef(ref, node);
    },
    [ref]
  );

  const {
    className: rootClassName,
    'data-invalid': dataInvalidProp,
    value,
    id,
    'aria-describedby': ariaDescribedByProp,
    ...passwordInputProps
  } = props;

  const passwordText = useMemo(() => {
    return typeof value === 'string' ? value : '';
  }, [value]);

  const checks = useMemo(
    () => getPasswordStrengthState(passwordText),
    [passwordText]
  );

  const showInvalidChecklist = isDataInvalid({
    'data-invalid': dataInvalidProp
  });

  const listId = id ? `${id}-password-strength` : undefined;
  const ariaDescribedBy = [listId, ariaDescribedByProp]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cn('flex flex-col gap-2', rootClassName)}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest('[data-password-strength-list]')) {
          return;
        }

        if (
          passwordInputProps.disabled ||
          shouldSkipInputContainerFocus(event.target)
        ) {
          return;
        }

        inputRef.current?.focus();
      }}
    >
      <PasswordInput
        {...passwordInputProps}
        id={id}
        ref={setInputRef}
        value={value}
        aria-describedby={ariaDescribedBy || undefined}
        data-invalid={dataInvalidProp}
      />
      <ul
        id={listId}
        data-password-strength-list=""
        className="flex flex-row flex-wrap gap-2 ps-0 mb-0 list-none"
        aria-live="polite"
      >
        {RULE_ORDER.map((rule) => {
          const satisfied = checks[rule];
          const chipClass = satisfied
            ? 'bg-success-bg text-success'
            : showInvalidChecklist
              ? 'bg-error-bg text-error'
              : 'bg-background-elevated text-text-secondary';

          return (
            <li
              key={rule}
              className={cn(
                'inline-flex h-[28px] min-h-[28px] shrink-0 flex-row items-center gap-1 rounded-md px-2 transition-colors duration-200 ease-out',
                chipClass
              )}
            >
              {satisfied ? (
                <ChecksIcon
                  className="size-4 shrink-0"
                  weight="regular"
                  aria-hidden
                />
              ) : (
                <InfoIcon
                  className="size-4 shrink-0"
                  weight="regular"
                  aria-hidden
                />
              )}
              <span className="text-[14px] font-medium leading-none">
                {t(RULE_I18N_KEY[rule])}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
});

PasswordInputWithStrength.displayName = 'PasswordInputWithStrength';
