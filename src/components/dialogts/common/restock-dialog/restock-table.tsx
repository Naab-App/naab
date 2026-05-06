import { useEffect, useRef, useState } from 'react';
import type { RestockItem } from '@/@types/pages/_app/stock/restock-dialog/restock-table';
import { PackageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { QuantityStepper } from '@/components/common/quantity-stepper/quantity-stepper';
import {
  Empty,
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
import { TruncateText } from '@/components/common/truncate-text';

interface RestockTableProps {
  items: RestockItem[];
  contentMinHeight: number;
  onUpdateQuantity: (stockItemId: string, quantity: number) => void;
}

const RESTOCK_TABLE_MAX_CONTENT_HEIGHT = 174;

export function RestockTable(props: RestockTableProps) {
  const { t } = useTranslation();
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const hasItems = props.items.length > 0;

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setHeight(Math.ceil(entry.contentRect.height));
      }
    });

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="overflow-hidden transition-[height] duration-300 ease-out"
      style={height !== undefined ? { height } : undefined}
    >
      <div ref={contentRef}>
        <Table className="w-full table-fixed min-w-0!">
          <TableHeader className="block w-full">
            <TableRow className="flex w-full">
              <TableHead
                className={
                  hasItems
                    ? 'flex-1 max-w-none text-start flex items-center'
                    : 'w-full max-w-none text-start flex items-center'
                }
              >
                {t('stock.restockDialog.productName')}
              </TableHead>
              {hasItems && (
                <TableHead className="w-32 text-center flex items-center justify-center">
                  {t('stock.restockDialog.amount')}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody
            className="block w-full overflow-y-auto"
            style={{
              minHeight: props.contentMinHeight,
              maxHeight: RESTOCK_TABLE_MAX_CONTENT_HEIGHT
            }}
          >
            {hasItems ? (
              props.items.map((item) => (
                <TableRow key={item.stockItemId} className="flex w-full">
                  <TableCell className="flex min-w-0 flex-1 items-center">
                    <TruncateText className="w-fit min-w-0 max-w-64 text-start font-medium">
                      {item.name}
                    </TruncateText>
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
                <TableCell colSpan={1} className="w-full max-w-none p-0">
                  <div
                    className="flex items-center justify-center"
                    style={{ minHeight: props.contentMinHeight }}
                  >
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
      </div>
    </div>
  );
}
