import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { AllCustomersTableHook } from '@/hooks/pages/_app/dashboard/all-customers-table';
import { cn } from '@/utils/common';

interface AllCustomersTableDataTableProps {
  allCustomersTable: AllCustomersTableHook;
}

interface AllCustomersTableDataTableComponentProps {
  props: AllCustomersTableDataTableProps;
}

export function AllCustomersTableDataTable(
  props: AllCustomersTableDataTableComponentProps
) {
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
                aria-label="تحديد جميع المرضى"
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
              الرقم
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              الاسم
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              البريد الإلكتروني
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              الهاتف
            </TableHead>
            <TableHead className="text-center text-sm font-semibold">
              الحالة
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.patients.map((patient) => (
            <TableRow key={patient.id} className="h-14">
              <TableCell className="text-center">
                <Checkbox
                  aria-label={`تحديد ${patient.name}`}
                  checked={table.selectedPatients.has(patient.id)}
                  onCheckedChange={(value) =>
                    handleRowSelection(patient.id, value)
                  }
                />
              </TableCell>
              <TableCell className="text-center text-sm font-semibold text-text-primary">
                {patient.id}
              </TableCell>
              <TableCell className="text-center text-sm text-text-primary">
                {patient.name}
              </TableCell>
              <TableCell className="text-center text-sm text-text-secondary">
                <span dir="ltr" className="font-mono text-xs sm:text-sm">
                  {patient.email}
                </span>
              </TableCell>
              <TableCell className="text-center text-sm text-text-secondary">
                <span dir="ltr">{patient.phone}</span>
              </TableCell>
              <TableCell className="text-center">
                <span
                  className={cn(
                    'inline-flex items-center justify-center rounded-xl px-3 py-1 text-xs',
                    table.statusMeta[patient.status].badge
                  )}
                >
                  {table.statusMeta[patient.status].label}
                </span>
              </TableCell>
            </TableRow>
          ))}
          {!table.patients.length && (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-12 text-sm text-text-secondary"
              >
                لا توجد نتائج مطابقة للفلاتر الحالية.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
