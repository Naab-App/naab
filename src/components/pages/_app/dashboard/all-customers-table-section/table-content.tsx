import {
  ArrowClockwise,
  CheckCircle,
  CheckSquare,
  UsersIcon,
  XCircle
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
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
  active: <CheckCircle weight="bold" />,
  followUp: <ArrowClockwise weight="bold" />,
  completed: <CheckSquare weight="bold" />,
  inactive: <XCircle weight="bold" />
};

export function AllCustomersTableDataTable(
  props: AllCustomersTableDataTableProps
) {
  const { t } = useTranslation();
  const table = props.allCustomersTable;

  return (
    <div className="rounded-lg md:rounded-xl overflow-hidden">
      <Table containerClassName="hide-scrollbar">
        <TableHeader>
          <TableRow className="h-11 md:h-13 hover:bg-background-base">
            <TableHead className="text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4 max-w-[120px] xl:max-w-none">
              {t('dashboard.allCustomers.table.headers.name')}
            </TableHead>
            <TableHead className="text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4 hidden sm:table-cell">
              {t('dashboard.allCustomers.table.headers.phone')}
            </TableHead>
            <TableHead className="text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4 hidden sm:table-cell">
              {t('dashboard.allCustomers.table.headers.lastVisit')}
            </TableHead>
            <TableHead className="text-start xl:text-center text-sm md:text-sm font-semibold px-3 md:px-4">
              {t('dashboard.allCustomers.table.headers.status')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.patients.map((patient) => (
            <TableRow
              key={patient.id}
              className="h-12 md:h-14 cursor-pointer"
              onClick={() => table.handleRowClick(patient.id)}
              onMouseEnter={() => table.handleRowHover(patient.id)}
            >
              <TableCell className="text-start xl:text-center text-sm md:text-sm text-text-primary px-3 md:px-4 max-w-[120px] xl:max-w-none">
                <span className="block truncate xl:overflow-visible xl:whitespace-normal">{patient.name}</span>
              </TableCell>
              <TableCell className="text-start xl:text-center text-sm md:text-sm text-text-secondary px-3 md:px-4 hidden sm:table-cell">
                <span dir="ltr">{patient.phone || '-'}</span>
              </TableCell>
              <TableCell className="text-start xl:text-center text-sm md:text-sm text-text-secondary px-3 md:px-4 hidden sm:table-cell">
                <span dir="ltr" className="font-mono text-sm md:text-sm">
                  {patient.lastVisit}
                </span>
              </TableCell>
              <TableCell className="text-start xl:text-center px-3 md:px-4">
                <Badge
                  variant={table.statusMeta[patient.status].variant}
                  icon={STATUS_ICONS[patient.status]}
                  className="text-xs md:text-xs px-2 md:px-2.5 py-0.5"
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
                <Empty className="border-0 p-0 min-h-[150px] md:min-h-[400px] flex items-center justify-center">
                  <EmptyHeader className="text-center">
                    <EmptyMedia variant="icon" className="mx-auto mb-2">
                      <UsersIcon className="size-5 md:size-5" />
                    </EmptyMedia>
                    <EmptyTitle className="text-base md:text-base">
                      {t('dashboard.allCustomers.table.emptyMessage')}
                    </EmptyTitle>
                    <EmptyDescription className="text-sm md:text-sm">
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
