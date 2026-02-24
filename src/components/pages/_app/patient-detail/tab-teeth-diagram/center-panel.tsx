import type { ReactNode } from 'react';
import { useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import {
  TeethSchema,
  type ToothConfig
} from '@/components/common/teeth-schema/teeth-schema';
import { DroppableToothWrapper } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/droppable-tooth-wrapper';
import { ToothPopoverContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-content';
import { useCenterPanel } from '@/hooks/pages/_app/patient-detail/center-panel';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface CenterPanelProps {
  diagram: TeethDiagramHook;
  isDragActive: boolean;
  isToothDropDisabled?: (toothNumber: number) => boolean;
}

export function CenterPanel(props: CenterPanelProps) {
  const { diagram, isDragActive, isToothDropDisabled } = props;
  const centerPanel = useCenterPanel({ diagram });

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode, config: ToothConfig) => {
      const hasTreatments = centerPanel.toothHasTreatments(toothNumber);
      const isPopoverOpen =
        centerPanel.openPopoverTooth === toothNumber && hasTreatments;

      return (
        <DroppableToothWrapper
          key={toothNumber}
          toothNumber={toothNumber}
          config={config}
          isDragActive={isDragActive}
          isDropDisabled={isToothDropDisabled?.(toothNumber) ?? false}
        >
          {isDragActive ? (
            toothElement
          ) : hasTreatments ? (
            <PopoverPrimitive.Root
              open={isPopoverOpen}
              onOpenChange={(isOpen) =>
                centerPanel.handlePopoverOpenChange(toothNumber, isOpen)
              }
            >
              <PopoverPrimitive.Trigger asChild>
                <div className="relative h-fit w-fit">{toothElement}</div>
              </PopoverPrimitive.Trigger>
              <AnimatePresence>
                {isPopoverOpen && (
                  <PopoverPrimitive.Portal forceMount>
                    <PopoverPrimitive.Content asChild forceMount sideOffset={8}>
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="z-50 w-72 max-h-[min(80vh,32rem)] overflow-hidden rounded-xl border bg-background-base p-0 shadow-md outline-hidden"
                      >
                        <ToothPopoverContent
                          toothNumber={toothNumber}
                          diagram={diagram}
                          t={centerPanel.translate}
                          onEmpty={centerPanel.closePopover}
                        />
                      </motion.div>
                    </PopoverPrimitive.Content>
                  </PopoverPrimitive.Portal>
                )}
              </AnimatePresence>
            </PopoverPrimitive.Root>
          ) : (
            toothElement
          )}
        </DroppableToothWrapper>
      );
    },
    [diagram, isDragActive, isToothDropDisabled, centerPanel]
  );

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-auto p-4">
      <TeethSchema
        selectedTooth={centerPanel.openPopoverTooth}
        onToothSelect={diagram.selectTooth}
        teethData={centerPanel.teethData}
        treatmentCatalogMap={centerPanel.treatmentCatalogMap}
        getToothHasHoverEffect={centerPanel.toothHasTreatments}
        renderToothWrapper={renderToothWrapper}
      />
    </div>
  );
}
