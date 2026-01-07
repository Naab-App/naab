import { GenderFemaleIcon, GenderMaleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';

type Gender = 'male' | 'female';

interface GenderSelectProps {
  value?: Gender | null;
  onChange?: (value: Gender) => void;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export function GenderSelect(props: GenderSelectProps) {
  const { t } = useTranslation();

  const handleSelect = (gender: Gender) => {
    if (props.disabled) return;
    props.onChange?.(gender);
  };

  return (
    <div className={cn('flex gap-3', props.className)}>
      <button
        type="button"
        disabled={props.disabled}
        onClick={() => handleSelect('male')}
        className={cn(
          'flex-1 flex items-center justify-center gap-2 h-10 px-4 rounded-xl border-2 transition-all duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
          props.value === 'male'
            ? 'border-primary bg-primary/10 text-primary'
            : 'border-border-default hover:border-border-dark text-muted-foreground hover:text-foreground',
          props.error && !props.value && 'border-error',
          props.disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <GenderMaleIcon
          className={cn(
            'size-5 transition-colors',
            props.value === 'male' ? 'text-primary' : 'text-muted-foreground'
          )}
        />
        <span className="text-sm font-medium">
          {t('patients.addPatientDialog.gender.male')}
        </span>
      </button>
      <button
        type="button"
        disabled={props.disabled}
        onClick={() => handleSelect('female')}
        className={cn(
          'flex-1 flex items-center justify-center gap-2 h-10 px-4 rounded-xl border-2 transition-all duration-150',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
          props.value === 'female'
            ? 'border-primary bg-primary/10 text-primary'
            : 'border-border-default hover:border-border-dark text-muted-foreground hover:text-foreground',
          props.error && !props.value && 'border-error',
          props.disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <GenderFemaleIcon
          className={cn(
            'size-5 transition-colors',
            props.value === 'female' ? 'text-primary' : 'text-muted-foreground'
          )}
        />
        <span className="text-sm font-medium">
          {t('patients.addPatientDialog.gender.female')}
        </span>
      </button>
    </div>
  );
}
