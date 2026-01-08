import {
  ArrowClockwise,
  CheckCircle,
  CheckSquare,
  UsersIcon,
  XCircle
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { AllCustomersTableHook } from '@/hooks/pages/_app/dashboard/all-customers-table';
import type { PatientStatus } from '@/hooks/pages/_app/dashboard/all-customers-table';

interface AllCustomersTableDataTableProps {
  allCustomersTable: AllCustomersTableHook;
}

interface AllCustomersTableDataTableComponentProps {
  props: AllCustomersTableDataTableProps;
}

const STATUS_ICONS: Record<PatientStatus, React.ReactNode> = {
  active: <CheckCircle weight="bold" />,
  followUp: <ArrowClockwise weight="bold" />,
  completed: <CheckSquare weight="bold" />,
  inactive: <XCircle weight="bold" />
};

export function AllCustomersTableDataTable(
  props: AllCustomersTableDataTableComponentProps
) {
  const { t } = useTranslation();
  const tableProps = props.props;
  const table = tableProps.allCustomersTable;

  const handleSelectAll = (value: boolean | 'indeterminate') => {
    table.handleSelectAll(value === true);
  };

  const handleRowSelection = (
    patientId: string,
    value: boolean | 'indeterminate'
  ) => {
    table.handleRowSelection(patientId, value === true);
  };

  return (
    <div className="rounded-xl overflow-hidden">
      <Table containerClassName="hide-scrollbar">
        <TableHeader>
          <TableRow className="h-13 hover:bg-background-base">
            <TableHead className="text-center">
              <Checkbox
                aria-label={t('dashboard.allCustomers.table.selectAllAria')}
                checked={
                  table.isAllSelected
                    ? true
                    : table.isIndeterminate
                      ? 'indeterminate'
                      : false
                }
                onCheckedChange={handleSelectAll}
              />
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              {t('dashboard.allCustomers.table.headers.name')}
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              {t('dashboard.allCustomers.table.headers.phone')}
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              {t('dashboard.allCustomers.table.headers.lastVisit')}
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              {t('dashboard.allCustomers.table.headers.status')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.patients.map((patient) => (
            <TableRow
              key={patient.id}
              className="h-14"
              onMouseEnter={() => table.handleRowHover(patient.id)}
            >
              <TableCell className="text-center">
                <Checkbox
                  aria-label={t('dashboard.allCustomers.table.selectRowAria', {
                    name: patient.name
                  })}
                  checked={table.selectedPatients.has(patient.id)}
                  onCheckedChange={(value) =>
                    handleRowSelection(patient.id, value)
                  }
                />
              </TableCell>
              <TableCell className="text-center text-sm text-text-primary">
                {patient.name}
              </TableCell>
              <TableCell className="text-center text-sm text-text-secondary">
                <span dir="ltr">{patient.phone || '-'}</span>
              </TableCell>
              <TableCell className="text-center text-sm text-text-secondary">
                <span dir="ltr" className="font-mono text-xs sm:text-sm">
                  {patient.lastVisit}
                </span>
              </TableCell>
              <TableCell className="text-center">
                <Badge
                  variant={table.statusMeta[patient.status].variant}
                  icon={STATUS_ICONS[patient.status]}
                >
                  {table.statusMeta[patient.status].label}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
          {!table.patients.length && (
            <tr className="hover:bg-transparent">
              <TableCell colSpan={5} className="py-12 text-center">
                <Empty className="border-0 p-0 min-h-[400px]">
                  <EmptyHeader>
                    <EmptyMedia variant="icon" className="mx-auto">
                      <UsersIcon className="size-5" />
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
