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
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';
import { formatCurrency } from '@/utils/common/currency';

export function ClinicDentistTable() {
  const { t } = useTranslation();
  const clinic = useClinic();
  const dentists = clinic.summary.byDentist;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {t('clinic.dentistEarnings.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {dentists.length === 0 ? (
          <p className="text-text-secondary text-sm text-center py-8">
            {t('clinic.dentistEarnings.empty')}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('clinic.dentistEarnings.name')}</TableHead>
                <TableHead className="text-center">
                  {t('clinic.dentistEarnings.rate')}
                </TableHead>
                <TableHead className="text-center">
                  {t('clinic.dentistEarnings.procedures')}
                </TableHead>
                <TableHead className="text-end">
                  {t('clinic.dentistEarnings.earnings')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dentists.map((dentist) => (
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
