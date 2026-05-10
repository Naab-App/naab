import { type PointerEvent as ReactPointerEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { writeClipboardText } from '@/utils/common/clipboard';
import { cn } from '@/utils/common/cn';

interface InformationItemsGridProps {
  items: TabPatientInformationItem[];
  alignAvailableToEnd?: boolean;
}

const itemValueClassName = 'max-w-full text-sm min-w-0';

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

    void writeClipboardText(props.dialRaw).then((didCopy) => {
      if (didCopy) {
        toast.success(t('patientDetail.phoneCopied'));
      }
    });
  };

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
    <div className="@container">
      <div className="grid grid-cols-1 @[360px]:grid-cols-2 @[760px]:grid-cols-4 gap-x-6 gap-y-4">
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
                  className={cn(
                    itemValueClassName,
                    'text-primary hover:underline'
                  )}
                >
                  {item.value}
                </TruncateText>
              ) : item.action ? (
                <div
                  className={cn(
                    'flex min-w-0 w-fit max-w-fit items-baseline gap-2',
                    props.alignAvailableToEnd ? 'self-end' : 'self-start'
                  )}
                >
                  <TruncateText
                    as="span"
                    className={cn(
                      itemValueClassName,
                      'w-fit max-w-fit',
                      item.isPlaceholder
                        ? 'text-text-tertiary'
                        : 'text-text-primary'
                    )}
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
                  className={cn(
                    itemValueClassName,
                    item.isPlaceholder
                      ? 'text-text-tertiary'
                      : 'text-text-primary'
                  )}
                >
                  {item.value}
                </TruncateText>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
