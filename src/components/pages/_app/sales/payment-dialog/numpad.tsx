import { useCallback } from 'react';

import { BackspaceIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

const NUMPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'Backspace']
] as const;

interface NumpadProps {
  className?: string;
  disabled?: boolean;
}

export function Numpad(props: NumpadProps) {
  const { t } = useTranslation();

  const dispatchKey = useCallback((key: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  }, []);

  const handleClear = useCallback(() => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })
    );
  }, []);

  return (
    <div className={cn('flex flex-col gap-2', props.className)}>
      <div className="grid grid-cols-3 gap-2">
        {NUMPAD_ROWS.map((row, rowIndex) =>
          row.map((key) => (
            <Button
              key={`${rowIndex}-${key}`}
              variant="outline"
              size="2xl"
              disabled={props.disabled}
              className={cn(
                'h-14 text-xl font-semibold select-none',
                'active:scale-[0.98] transition-transform duration-75'
              )}
              onClick={() => dispatchKey(key)}
            >
              {key === 'Backspace' ? (
                <BackspaceIcon weight="duotone" className="size-6" />
              ) : (
                key
              )}
            </Button>
          ))
        )}
      </div>
      <Button
        variant="secondary"
        size="2xl"
        disabled={props.disabled}
        className="h-12 text-base font-medium select-none"
        onClick={handleClear}
      >
        {t('common.tooltips.clear' as never)}
      </Button>
    </div>
  );
}
