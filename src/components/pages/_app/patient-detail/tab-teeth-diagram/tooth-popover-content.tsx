import { useMemo, useState } from 'react';

import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
  MinusCircleIcon,
  PlusCircleIcon,
  XIcon,
} from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PopoverClose } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { formatCurrency } from '@/utils/common';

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

  const addedIds = useMemo(() => new Set(added.map((a) => a.treatmentId)), [added]);

  const notAdded = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diagram.treatmentsCatalog.filter(
      (tr: { id: string; name: string; code?: string | null }) => {
        if (addedIds.has(tr.id)) return false;
        if (!q) return true;
        return (
          tr.name.toLowerCase().includes(q) ||
          (tr.code && tr.code.toLowerCase().includes(q))
        );
      }
    );
  }, [diagram.treatmentsCatalog, addedIds, search]);

  const showSearch = diagram.treatmentsCatalog.length > 6;

  return (
    <div className="flex flex-col w-full max-h-[inherit] overflow-hidden">
      <div className="flex items-center justify-between px-3 pt-3 pb-1 shrink-0">
        <span className="text-sm font-semibold text-text-primary">
          {t('teethDiagram.tooth', 'Tooth')} #{toothNumber}
        </span>
        <PopoverClose asChild>
          <Button variant="ghost" size="equal" className="size-6 -me-1">
            <XIcon className="size-3.5" weight="bold" />
          </Button>
        </PopoverClose>
      </div>

      {showSearch && (
        <div className="px-3 pt-1 pb-0 shrink-0">
          <div className="relative">
            <MagnifyingGlassIcon className="size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-text-tertiary" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('teethDiagram.searchTreatments', 'Search treatments...')}
              className="ps-8 h-7 text-xs"
            />
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 min-h-0">
        <div className="px-1.5 py-1.5">
          {added.length > 0 && (
            <div>
              <span className="px-2 text-[10px] font-medium uppercase text-text-tertiary tracking-wider">
                {t('teethDiagram.addedTreatments', 'Added')} ({added.length})
              </span>
              <div className="mt-1 space-y-px">
                {added.map((item) => (
                  <button
                    key={item.toothTreatmentId}
                    type="button"
                    onClick={() => diagram.removeToothTreatment(item.visitId, item.toothTreatmentId)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start group hover:bg-error/5 transition-colors duration-100"
                  >
                    <CheckCircleIcon
                      className="size-4 text-primary shrink-0 group-hover:hidden"
                      weight="fill"
                    />
                    <MinusCircleIcon
                      className="size-4 text-error shrink-0 hidden group-hover:block"
                      weight="fill"
                    />
                    <span
                      className="size-2 rounded-full shrink-0 ring-1 ring-black/5"
                      style={{ backgroundColor: item.treatmentColor }}
                    />
                    <span className="text-xs text-text-primary truncate flex-1">
                      {item.treatmentName}
                    </span>
                    <span className="text-[10px] text-text-tertiary tabular-nums shrink-0">
                      {formatCurrency(item.effectivePrice)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {added.length > 0 && notAdded.length > 0 && (
            <Separator className="my-1.5" />
          )}

          {notAdded.length > 0 && (
            <div>
              <span className="px-2 text-[10px] font-medium uppercase text-text-tertiary tracking-wider">
                {t('teethDiagram.notAddedTreatments', 'Not Added')}
              </span>
              <div className="mt-1 space-y-px">
                {notAdded.map((tr: { id: string; name: string; color: string; code?: string | null; price?: number }) => {
                  const overridePrice = diagram.priceOverrides.get(tr.id);
                  const displayPrice = overridePrice ?? tr.price ?? 0;

                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => diagram.addTreatmentToTooth(tr.id, toothNumber)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start group hover:bg-primary/5 transition-colors duration-100"
                    >
                      <PlusCircleIcon
                        className="size-4 text-text-tertiary shrink-0 group-hover:text-primary transition-colors duration-100"
                        weight="regular"
                      />
                      <span
                        className="size-2 rounded-full shrink-0 ring-1 ring-black/5"
                        style={{ backgroundColor: tr.color }}
                      />
                      <span className="text-xs text-text-secondary truncate flex-1 group-hover:text-text-primary transition-colors duration-100">
                        {tr.name}
                      </span>
                      <span className="text-[10px] text-text-tertiary tabular-nums shrink-0">
                        {formatCurrency(displayPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {added.length === 0 && notAdded.length === 0 && (
            <p className="text-xs text-text-tertiary py-4 text-center">
              {t('teethDiagram.noTreatmentsFound', 'No treatments found')}
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
