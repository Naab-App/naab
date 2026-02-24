import { useEffect, useRef, useState } from 'react';
import { FunnelIcon, PlusIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { FilterGroupContent } from '@/components/common/data-table/advanced-filters/filter-group-content';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  type UseAdvancedFiltersReturn,
  useAdvancedFiltersSelector
} from '@/hooks/common/use-advanced-filters';

const BLUR_TRANSITION = {
  duration: 0.35,
  ease: [0.16, 1, 0.3, 1]
} as const;

const HEIGHT_TRANSITION = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.7
} as const;

function useResizeHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  const isFirstRender = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new ResizeObserver(() => {
      const measured = el.scrollHeight;
      if (isFirstRender.current) {
        isFirstRender.current = false;
        setHeight(measured);

        return;
      }
      setHeight(measured);
    });

    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return { ref, height };
}

interface AdvancedFilterBuilderProps {
  advancedFilters: UseAdvancedFiltersReturn;
}

function FilterEmptyState(props: { onAddRule: () => void }) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={props.onAddRule}
      className="flex items-center gap-3.5 w-full px-4 py-3.5 text-start rounded-lg hover:bg-background-elevated/50 transition-colors cursor-pointer"
    >
      <div className="flex items-center justify-center size-10 rounded-xl bg-primary/8 ring-1 ring-primary/15 shrink-0">
        <FunnelIcon weight="duotone" className="size-5 text-primary" />
      </div>
      <div className="flex flex-col gap-0.5 flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary">
          {t('common.advancedFilter.emptyState.title')}
        </p>
        <p className="text-xs text-text-tertiary leading-relaxed">
          {t('common.advancedFilter.emptyState.description')}
        </p>
      </div>
      <div className="flex items-center gap-1.5 text-xs font-medium text-primary shrink-0">
        <PlusIcon weight="bold" className="size-3.5" />
        {t('common.advancedFilter.emptyState.add')}
      </div>
    </button>
  );
}

function FilterBuilderContent(props: AdvancedFilterBuilderProps) {
  const { t } = useTranslation();
  const root = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.root
  );
  const hasPendingChanges = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.hasPendingChanges
  );
  const isActive = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.isActive
  );

  return (
    <div className="flex flex-col">
      <ScrollArea className="max-h-[28rem]">
        <div className="p-4">
          <FilterGroupContent
            advancedFilters={props.advancedFilters}
            group={root}
            depth={0}
          />
        </div>
      </ScrollArea>
      <div className="px-4 pb-4 flex flex-col gap-3">
        <Separator />
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-3 whitespace-nowrap text-text-tertiary hover:text-error"
            onClick={props.advancedFilters.clearAll}
            disabled={!isActive && !hasPendingChanges}
          >
            {t('common.reset')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="h-8 px-3 whitespace-nowrap"
            onClick={props.advancedFilters.apply}
            disabled={!hasPendingChanges}
          >
            {t('common.apply')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AdvancedFilterBuilder(props: AdvancedFilterBuilderProps) {
  const root = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.root
  );
  const isEmpty = root.items.length === 0;
  const { ref, height } = useResizeHeight();

  return (
    <motion.div
      animate={{ height }}
      transition={HEIGHT_TRANSITION}
      className="overflow-hidden"
    >
      <div ref={ref}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={isEmpty ? 'empty' : 'builder'}
            initial={{ opacity: 0, y: 6, filter: 'blur(12px)', scale: 0.98 }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, y: -6, filter: 'blur(12px)', scale: 0.98 }}
            transition={BLUR_TRANSITION}
          >
            {isEmpty ? (
              <FilterEmptyState
                onAddRule={() => props.advancedFilters.addRule(root.id)}
              />
            ) : (
              <FilterBuilderContent advancedFilters={props.advancedFilters} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
