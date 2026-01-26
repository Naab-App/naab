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
import { formatCurrency, formatDate } from '@/utils/common';

export function TreasuryRecentTransactions() {
  const { t, i18n } = useTranslation();
  const treasury = useTreasury();
  const transactions = treasury.summary.recentTransactions;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {t('treasury.recentTransactions.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <p className="text-text-secondary text-sm text-center py-8">
            {t('treasury.recentTransactions.empty')}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  {t('treasury.recentTransactions.invoice')}
                </TableHead>
                <TableHead className="text-end">
                  {t('treasury.recentTransactions.clinic')}
                </TableHead>
                <TableHead className="text-end">
                  {t('treasury.recentTransactions.dentist')}
                </TableHead>
                <TableHead className="text-end">
                  {t('treasury.recentTransactions.date')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.slice(0, 10).map((transaction) => (
                <TableRow key={transaction.paymentId}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {transaction.invoiceNumber}
                      </span>
                      <span className="text-xs text-text-secondary">
                        {transaction.patientName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-end text-success font-medium">
                    {formatCurrency(transaction.clinicShare)}
                  </TableCell>
                  <TableCell className="text-end text-text-secondary">
                    {formatCurrency(transaction.dentistShare)}
                  </TableCell>
                  <TableCell className="text-end text-text-secondary text-sm">
                    {formatDate(i18n.language, transaction.receivedAt)}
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
