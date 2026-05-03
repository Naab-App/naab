import { type PointerEvent as ReactPointerEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { cn } from '@/utils/common/cn';

interface InformationItemsGridProps {
  items: TabPatientInformationItem[];
  alignAvailableToEnd?: boolean;
}

function ContactPhoneValue(props: { dialRaw: string; displayValue: string }) {
  const { t } = useTranslation();
  const pointerTypeRef = useRef<string | null>(null);

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) {
      return;
    }
    pointerTypeRef.current = event.pointerType;
  };

  const handlePointerCancel = () => {
    pointerTypeRef.current = null;
  };

  const handleClick = () => {
    const pointerType = pointerTypeRef.current;
    pointerTypeRef.current = null;

    if (pointerType === 'touch') {
      window.location.href = `tel:${props.dialRaw}`;

      return;
    }

    void navigator.clipboard.writeText(props.dialRaw);
    toast.success(t('patientDetail.phoneCopied'));
  };

  return (
    <TruncateText
      as="button"
      type="button"
      dir="ltr"
      className={cn(
        'text-sm text-primary hover:underline min-w-0 max-w-fitl',
        'font-inherit bg-transparent border-0 p-0 cursor-pointer'
      )}
      onPointerDown={handlePointerDown}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
    >
      {props.displayValue}
    </TruncateText>
  );
}

export function InformationItemsGrid(props: InformationItemsGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
      {props.items.map((item) => {
        const textAlignClass =
          props.alignAvailableToEnd && !item.isPlaceholder
            ? 'text-end'
            : 'text-start';

        return (
          <div
            key={item.label}
            className={cn(
              'flex min-w-0 flex-col gap-1 overflow-hidden',
              item.wide && 'col-span-2 lg:col-span-3',
              textAlignClass
            )}
          >
            <span className="shrink-0 text-xs font-medium text-text-secondary text-start">
              {item.label}
            </span>
            {item.phoneDialRaw && !item.isPlaceholder ? (
              <ContactPhoneValue
                dialRaw={item.phoneDialRaw}
                displayValue={item.value}
              />
            ) : item.href ? (
              <TruncateText
                as="a"
                href={item.href}
                dir="ltr"
                target={
                  item.href.startsWith('http://') ||
                  item.href.startsWith('https://')
                    ? '_blank'
                    : undefined
                }
                rel={
                  item.href.startsWith('http://') ||
                  item.href.startsWith('https://')
                    ? 'noreferrer'
                    : undefined
                }
                className="text-sm text-primary hover:underline min-w-0 max-w-fitl"
              >
                {item.value}
              </TruncateText>
            ) : item.action ? (
              <div
                className={cn(
                  'flex min-w-0 items-baseline gap-2',
                  props.alignAvailableToEnd ? 'justify-end' : 'justify-start'
                )}
              >
                <TruncateText
                  as="span"
                  className={`text-sm min-w-0 ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                >
                  {item.value}
                </TruncateText>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto shrink-0 p-0 text-sm font-medium text-primary"
                  onClick={item.action.onClick}
                  disabled={item.action.disabled}
                >
                  {item.action.label}
                </Button>
              </div>
            ) : (
              <TruncateText
                as="span"
                className={`text-sm min-w-0 ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
              >
                {item.value}
              </TruncateText>
            )}
          </div>
        );
      })}
    </div>
  );
}
