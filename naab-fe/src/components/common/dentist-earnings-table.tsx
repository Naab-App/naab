import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { formatCurrency } from '@/utils/common/currency';

interface DentistEarningsRow {
  dentistId: string;
  dentistName: string;
  commissionRate: number | string;
  procedureCount: number;
  totalEarnings: number | string;
}

interface DentistEarningsTableProps {
  dentists: DentistEarningsRow[];
  translationPrefix: 'clinic.dentistEarnings' | 'treasury.dentistEarnings';
}

export function DentistEarningsTable(props: DentistEarningsTableProps) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {t(`${props.translationPrefix}.title`)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {props.dentists.length === 0 ? (
          <p className="text-text-secondary text-sm text-center py-8">
            {t(`${props.translationPrefix}.empty`)}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t(`${props.translationPrefix}.name`)}</TableHead>
                <TableHead className="text-center">
                  {t(`${props.translationPrefix}.rate`)}
                </TableHead>
                <TableHead className="text-center">
                  {t(`${props.translationPrefix}.procedures`)}
                </TableHead>
                <TableHead className="text-end">
                  {t(`${props.translationPrefix}.earnings`)}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {props.dentists.map((dentist) => (
                <TableRow key={dentist.dentistId}>
                  <TableCell className="font-medium">
                    {dentist.dentistName}
                  </TableCell>
                  <TableCell className="text-center">
                    {dentist.commissionRate}%
                  </TableCell>
                  <TableCell className="text-center">
                    {dentist.procedureCount}
                  </TableCell>
                  <TableCell className="text-end font-medium">
                    {formatCurrency(dentist.totalEarnings)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
