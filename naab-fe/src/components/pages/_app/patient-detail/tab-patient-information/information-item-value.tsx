import { TruncateText } from '@/components/common/truncate-text';
import { ContactPhoneValue } from '@/components/pages/_app/patient-detail/tab-patient-information/contact-phone-value';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { cn } from '@/utils/common/cn';

const itemValueClassName = 'max-w-full text-sm min-w-0';

interface InformationItemValueProps {
  item: TabPatientInformationItem;
  alignAvailableToEnd?: boolean;
}

function isExternalHref(href: string) {
  return href.startsWith('http://') || href.startsWith('https://');
}

export function InformationItemValue(props: InformationItemValueProps) {
  const item = props.item;
  const placeholderClass = item.isPlaceholder
    ? 'text-text-tertiary'
    : 'text-text-primary';
  const monospaceClass = item.isMonospace ? 'font-mono tabular-nums' : undefined;

  if (item.phoneDialRaw && !item.isPlaceholder) {
    return (
      <ContactPhoneValue
        dialRaw={item.phoneDialRaw}
        displayValue={item.value}
      />
    );
  }

  if (item.href) {
    const external = isExternalHref(item.href);

    return (
      <TruncateText
        as="a"
        href={item.href}
        dir="ltr"
        target={external ? '_blank' : undefined}
        rel={external ? 'noreferrer' : undefined}
        className={cn(
          itemValueClassName,
          'text-primary hover:underline',
          monospaceClass
        )}
      >
        {item.value}
      </TruncateText>
    );
  }

  if (item.action) {
    return (
      <div
        className={cn(
          'flex min-w-0 w-fit max-w-fit items-baseline gap-2',
          props.alignAvailableToEnd ? 'self-end' : 'self-start'
        )}
      >
        {item.badgeVariant ? (
          <Badge variant={item.badgeVariant} size="sm">
            {item.value}
          </Badge>
        ) : (
          <TruncateText
            as="span"
            className={cn(
              itemValueClassName,
              'w-fit max-w-fit',
              placeholderClass,
              monospaceClass
            )}
          >
            {item.value}
          </TruncateText>
        )}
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
    );
  }

  if (item.badgeVariant) {
    return (
      <Badge variant={item.badgeVariant} size="sm">
        {item.value}
      </Badge>
    );
  }

  return (
    <TruncateText
      as="span"
      className={cn(
        itemValueClassName,
        placeholderClass,
        monospaceClass
      )}
    >
      {item.value}
    </TruncateText>
  );
}
