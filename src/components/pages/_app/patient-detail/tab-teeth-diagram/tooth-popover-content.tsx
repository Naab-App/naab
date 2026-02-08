import { useMemo, useState } from 'react';

import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
  MinusCircleIcon,
  PlusCircleIcon,
  ToothIcon,
  XIcon,
} from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PopoverClose } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn, formatCurrency } from '@/utils/common';

interface ToothPopoverContentProps {
  toothNumber: number;
  diagram: TeethDiagramHook;
  t: (key: string, fallback?: string) => string;
}

interface AddedTreatment {
  toothTreatmentId: string;
  visitId: string;
  treatmentId: string;
  treatmentName: string;
  treatmentColor: string;
  effectivePrice: number;
}

export function ToothPopoverContent(props: ToothPopoverContentProps) {
  const { toothNumber, diagram, t } = props;
  const [search, setSearch] = useState('');

  const added = useMemo(() => {
    const items: AddedTreatment[] = [];
    for (const v of diagram.visits) {
      if (v.status === 'completed' || v.status === 'cancelled') continue;
      for (const tt of v.toothTreatments) {
        if (tt.toothNumber === toothNumber) {
          items.push({
            toothTreatmentId: tt.id,
            visitId: v.id,
            treatmentId: tt.treatmentId,
            treatmentName: tt.treatmentName,
            treatmentColor: tt.treatmentColor,
            effectivePrice: tt.effectivePrice,
          });
        }
      }
    }
    return items;
  }, [diagram.visits, toothNumber]);

  const addedMap = useMemo(() => {
    const map = new Map<string, AddedTreatment>();
    for (const a of added) {
      if (!map.has(a.treatmentId)) {
        map.set(a.treatmentId, a);
      }
    }
    return map;
  }, [added]);

  const MAX_VISIBLE = 15;

  const treatments = useMemo(() => {
    const q = search.trim().toLowerCase();
    const results: Array<{
      id: string;
      name: string;
      color: string;
      price: number;
      isAdded: boolean;
      toothTreatmentId?: string;
      visitId?: string;
    }> = [];

    for (const tr of diagram.treatmentsCatalog) {
      if (q && !tr.name.toLowerCase().includes(q) && !(tr.code && tr.code.toLowerCase().includes(q))) continue;

      const addedItem = addedMap.get(tr.id);
      const overridePrice = diagram.priceOverrides.get(tr.id);

      results.push({
        id: tr.id,
        name: tr.name,
        color: tr.color,
        price: addedItem ? addedItem.effectivePrice : (overridePrice ?? tr.price ?? 0),
        isAdded: !!addedItem,
        toothTreatmentId: addedItem?.toothTreatmentId,
        visitId: addedItem?.visitId,
      });

      if (results.length >= MAX_VISIBLE) break;
    }

    return results;
  }, [diagram.treatmentsCatalog, addedMap, search, diagram.priceOverrides]);

  const showSearch = diagram.treatmentsCatalog.length > MAX_VISIBLE;

  return (
    <div className="flex flex-col w-full max-h-[inherit] overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-4 pb-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center size-8 rounded-lg bg-primary/10">
            <ToothIcon className="size-4.5 text-primary" weight="duotone" />
          </div>
          <div>
            <span className="text-sm font-semibold text-text-primary">
              {t('teethDiagram.tooth', 'Tooth')} #{toothNumber}
            </span>
          </div>
        </div>
        <PopoverClose asChild>
          <Button variant="ghost" size="equal" className="size-7 -me-1">
            <XIcon className="size-4" weight="bold" />
          </Button>
        </PopoverClose>
      </div>
      {showSearch && (
        <div className="px-4 pt-1 pb-2 shrink-0">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('teethDiagram.searchTreatments', 'Search treatments...')}
            prefixIcon={<MagnifyingGlassIcon className="size-4" />}
          />
        </div>
      )}
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-2 py-2 space-y-0.5">
          {treatments.map((item) => (
            <button
              key={item.isAdded ? `added-${item.id}` : item.id}
              type="button"
              onClick={() => {
                if (item.isAdded && item.visitId && item.toothTreatmentId) {
                  diagram.removeToothTreatment(item.visitId, item.toothTreatmentId);
                } else if (!item.isAdded) {
                  diagram.addTreatmentToTooth(item.id, toothNumber);
                }
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start group transition-colors duration-100',
                item.isAdded ? 'hover:bg-error/5' : 'hover:bg-primary/5'
              )}
            >
              {item.isAdded ? (
                <>
                  <CheckCircleIcon
                    className="size-5 text-primary shrink-0 group-hover:hidden"
                    weight="fill"
                  />
                  <MinusCircleIcon
                    className="size-5 text-error shrink-0 hidden group-hover:block"
                    weight="fill"
                  />
                </>
              ) : (
                <PlusCircleIcon
                  className="size-5 text-text-tertiary shrink-0 group-hover:text-primary transition-colors duration-100"
                  weight="regular"
                />
              )}
              <span
                className="size-2.5 rounded-full shrink-0 ring-1 ring-black/5"
                style={{ backgroundColor: item.color }}
              />
              <span
                className={cn(
                  'text-sm truncate flex-1 transition-colors duration-100',
                  item.isAdded ? 'text-text-primary' : 'text-text-secondary group-hover:text-text-primary'
                )}
              >
                {item.name}
              </span>
              <span className="text-xs text-text-tertiary tabular-nums shrink-0">
                {formatCurrency(item.price)}
              </span>
            </button>
          ))}
          {treatments.length === 0 && (
            <p className="text-sm text-text-tertiary py-6 text-center">
              {t('teethDiagram.noTreatmentsFound', 'No treatments found')}
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
