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
import { useTreasury } from '@/hooks/pages/_app/treasury';
import { formatCurrency } from '@/utils/common';

export function TreasuryDentistTable() {
  const { t } = useTranslation();
  const treasury = useTreasury();
  const dentists = treasury.summary.byDentist;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {t('treasury.dentistEarnings.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {dentists.length === 0 ? (
          <p className="text-text-secondary text-sm text-center py-8">
            {t('treasury.dentistEarnings.empty')}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('treasury.dentistEarnings.name')}</TableHead>
                <TableHead className="text-center">
                  {t('treasury.dentistEarnings.rate')}
                </TableHead>
                <TableHead className="text-center">
                  {t('treasury.dentistEarnings.procedures')}
                </TableHead>
                <TableHead className="text-end">
                  {t('treasury.dentistEarnings.earnings')}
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
