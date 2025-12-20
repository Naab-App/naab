import { Badge } from '@/components/ui/badge';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface PatientInformationItemProps {
  item: TabPatientInformationItem;
}

interface PatientInformationItemComponentProps {
  props: PatientInformationItemProps;
}

export function PatientInformationItem(
  props: PatientInformationItemComponentProps
) {
  const itemProps = props.props;
  const item = itemProps.item;
  const isExternalHref =
    item.href?.startsWith('http://') || item.href?.startsWith('https://');

  const valueClassName = item.isMonospace
    ? 'font-mono text-sm break-all'
    : 'text-base break-words leading-relaxed';

  const valueColorClassName = item.isPlaceholder
    ? 'text-text-tertiary'
    : 'text-text-primary';

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-text-secondary">
        {item.label}
      </span>
      {item.badgeVariant ? (
        <Badge variant={item.badgeVariant}>{item.value}</Badge>
      ) : item.href ? (
        <a
          href={item.href}
          target={isExternalHref ? '_blank' : undefined}
          rel={isExternalHref ? 'noreferrer' : undefined}
          className="text-base text-primary hover:underline break-all"
        >
          {item.value}
        </a>
      ) : (
        <span className={`${valueClassName} ${valueColorClassName}`}>
          {item.value}
        </span>
      )}
    </div>
  );
}
