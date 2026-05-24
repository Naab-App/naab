import { FunnelSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { AllPatientsTableHook } from '@/hooks/pages/_app/dashboard/all-patients-table';
import type { PatientActivityFilter } from '@/utils/common/patient-activity-filter';

interface AllPatientsActivityFilterProps {
  allPatientsTable: Pick<
    AllPatientsTableHook,
    'activityFilter' | 'setActivityFilter' | 'activityFilterOptions'
  >;
}

export function AllPatientsActivityFilter(props: AllPatientsActivityFilterProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();

  return (
    <Select
      value={props.allPatientsTable.activityFilter}
      onValueChange={(value) => {
        props.allPatientsTable.setActivityFilter(value as PatientActivityFilter);
      }}
    >
      {isMobile ? (
        <SelectTrigger
          showChevron={false}
          className="size-10 shrink-0 p-0 ps-0 pe-0 justify-center [&>span]:contents"
        >
          <FunnelSimpleIcon className="size-4 shrink-0" weight="bold" />
        </SelectTrigger>
      ) : (
        <SelectTrigger className="w-auto min-w-45 shrink-0">
          <SelectValue
            placeholder={t(
              'dashboard.allCustomers.filters.activityPlaceholder'
            )}
          />
        </SelectTrigger>
      )}
      <SelectContent align={isMobile ? 'end' : undefined}>
        <SelectItem value="all">
          {t('dashboard.allCustomers.filters.allPatients')}
        </SelectItem>
        {props.allPatientsTable.activityFilterOptions.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="w-full"
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
