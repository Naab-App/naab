import { forwardRef } from 'react';
import { ChecksIcon, InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { PasswordInput } from '@/components/common/password-input/password-input';
import {
  type PasswordStrengthRuleId,
  getPasswordStrengthState
} from '@/components/common/password-input/password-strength';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

type PasswordInputWithStrengthProps = React.ComponentProps<typeof PasswordInput>;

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
  const {
    className: rootClassName,
    value,
    'aria-describedby': _ariaDescribedBy,
    ...passwordInputProps
  } = props;

  const passwordText = typeof value === 'string' ? value : '';
  const checks = getPasswordStrengthState(passwordText);
  const showInvalidChecklist = isDataInvalid(props);

  return (
    <div className={cn('flex flex-col gap-2', rootClassName)}>
      <PasswordInput {...passwordInputProps} ref={ref} value={value} />
      <ul
        data-password-strength-list=""
        className="mb-0 flex list-none flex-row flex-wrap gap-2 ps-0"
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
                <ChecksIcon className="size-4 shrink-0" weight="regular" />
              ) : (
                <InfoIcon className="size-4 shrink-0" weight="regular" />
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
