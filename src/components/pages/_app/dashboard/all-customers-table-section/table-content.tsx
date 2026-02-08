import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon,
  CheckCircleIcon,
  MinusCircleIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { AllCustomersTableHook, PatientStatus } from '@/hooks/pages/_app/dashboard/all-customers-table';

interface AllCustomersTableDataTableProps {
  allCustomersTable: AllCustomersTableHook;
}

const STATUS_ICONS: Record<PatientStatus, React.ReactNode> = {
  active: <CheckCircleIcon weight="bold" />,
  inactive: <MinusCircleIcon weight="bold" />
};

export function AllCustomersTableDataTable(
  props: AllCustomersTableDataTableProps
) {
  const { t } = useTranslation();
  const table = props.allCustomersTable;
  const getSortDirection = (columnId: string) => {
    const entry = table.sorting.find((item) => item.id === columnId);
    if (!entry) return 'none';
    return entry.desc ? 'desc' : 'asc';
  };
  const renderSortIcon = (direction: 'asc' | 'desc' | 'none') => {
    if (direction === 'asc') {
      return <CaretUpIcon className="size-4 text-text-primary" weight="bold" />;
    }
    if (direction === 'desc') {
      return (
        <CaretDownIcon className="size-4 text-text-primary" weight="bold" />
      );
    }
    return (
      <CaretUpDownIcon className="size-4 text-text-tertiary/70" weight="bold" />
    );
  };
  const renderSortableHeader = (
    columnId: string,
    label: string,
    className?: string
  ) => {
    const direction = getSortDirection(columnId);
    const ariaSort =
      direction === 'asc'
        ? 'ascending'
        : direction === 'desc'
          ? 'descending'
          : 'none';
    return (
      <TableHead className={className} aria-sort={ariaSort}>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 px-0 font-semibold hover:bg-transparent"
          onClick={() => table.handleSortingChange(columnId)}
        >
          <TruncateText>{label}</TruncateText>
          {renderSortIcon(direction)}
        </Button>
      </TableHead>
    );
  };
  const getGenderLabel = (gender: string | null) => {
    if (!gender) return '-';
    const genderKey = `dashboard.allCustomers.gender.${gender}` as const;
    return t(genderKey);
  };

  return (
    <div className="rounded-lg md:rounded-xl overflow-hidden">
      <Table containerClassName="hide-scrollbar">
        <TableHeader>
          <TableRow className="h-11 md:h-13 hover:bg-background-base">
            {renderSortableHeader(
              'name',
              t('dashboard.allCustomers.table.headers.name'),
              'text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4 max-w-[120px] xl:max-w-none'
            )}
            {renderSortableHeader(
              'phone',
              t('dashboard.allCustomers.table.headers.phone'),
              'text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4 hidden sm:table-cell'
            )}
            <TableHead className="text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4 hidden sm:table-cell">
              <TruncateText className="font-semibold">
                {t('dashboard.allCustomers.table.headers.gender')}
              </TruncateText>
            </TableHead>
            {renderSortableHeader(
              'status',
              t('dashboard.allCustomers.table.headers.status'),
              'text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4'
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.patients.map((patient) => (
            <TableRow
              key={patient.id}
              className="h-12 md:h-14 cursor-pointer"
              onClick={() => table.handleRowClick(patient.id)}
            >
              <TableCell className="text-start xl:text-center text-sm md:text-sm text-text-primary px-3 md:px-4 max-w-[120px] xl:max-w-none">
                <TruncateText className="max-w-[120px]">{patient.name}</TruncateText>
              </TableCell>
              <TableCell className="text-start xl:text-center text-sm md:text-sm text-text-secondary px-3 md:px-4 hidden sm:table-cell">
                <span dir="ltr">{patient.phone || '-'}</span>
              </TableCell>
              <TableCell className="text-start xl:text-center text-sm md:text-sm text-text-secondary px-3 md:px-4 hidden sm:table-cell">
                {getGenderLabel(patient.gender)}
              </TableCell>
              <TableCell className="text-start xl:text-center px-3 md:px-4">
                <Badge
                  variant={table.statusMeta[patient.status].variant}
                  icon={STATUS_ICONS[patient.status]}
                  className="uppercase tracking-wide text-xs md:text-xs px-2 md:px-2.5 py-0.5"
                >
                  <span className="hidden sm:inline">
                    {table.statusMeta[patient.status].label}
                  </span>
                </Badge>
              </TableCell>
            </TableRow>
          ))}
          {!table.patients.length && (
            <tr className="hover:bg-transparent">
              <TableCell colSpan={4} className="py-8 md:py-12">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <UsersIcon className="size-5 md:size-5" />
                    </EmptyMedia>
                    <EmptyTitle>
                      {t('dashboard.allCustomers.table.emptyMessage')}
                    </EmptyTitle>
                    <EmptyDescription>
                      {t('dashboard.allCustomers.table.emptyDescription')}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </tr>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
