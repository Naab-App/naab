import { PackageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { QuantityStepper } from '@/components/common/quantity-stepper';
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

interface RestockItem {
  stockItemId: string;
  name: string;
  quantity: number;
  maxQuantity?: number;
}

interface RestockTableProps {
  items: RestockItem[];
  onUpdateQuantity: (stockItemId: string, quantity: number) => void;
}

export function RestockTable(props: RestockTableProps) {
  const { t } = useTranslation();

  return (
    <Table className="w-full table-fixed min-w-0!">
      <TableHeader className="block w-full">
        <TableRow className="flex w-full">
          <TableHead className="flex-1 text-start flex items-center">
            {t('stock.restockDialog.productName')}
          </TableHead>
          <TableHead className="w-32 text-center flex items-center justify-center">
            {t('stock.restockDialog.amount')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="block w-full min-h-[179px] max-h-[179px] overflow-y-auto">
        {props.items.length > 0 ? (
          props.items.map((item) => (
            <TableRow key={item.stockItemId} className="flex w-full">
              <TableCell className="flex-1 flex items-center">
                <span className="font-medium">{item.name}</span>
              </TableCell>
              <TableCell className="w-32 flex items-center">
                <div className="flex justify-center w-full">
                  <QuantityStepper
                    size="md"
                    value={item.quantity}
                    min={0}
                    max={item.maxQuantity}
                    onChange={(value) =>
                      props.onUpdateQuantity(item.stockItemId, value)
                    }
                  />
                </div>
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow className="flex w-full border-b-0 [&:hover>td]:bg-transparent">
            <TableCell colSpan={2} className="w-full p-0">
              <div className="flex min-h-[120px] items-center justify-center">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <PackageIcon className="size-5" />
                    </EmptyMedia>
                    <EmptyTitle>
                      {t('stock.restockDialog.emptyStateTitle')}
                    </EmptyTitle>
                  </EmptyHeader>
                </Empty>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
