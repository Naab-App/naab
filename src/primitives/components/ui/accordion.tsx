'use client';

import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion';
import { CaretDownIcon } from '@phosphor-icons/react';
import { useDirection } from '@/hooks/common/use-direction';
import { cn } from '@/utils/common/cn';

function Accordion(props: AccordionPrimitive.Root.Props) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />;
}

function AccordionItem(props: AccordionPrimitive.Item.Props) {
  const { className, ...itemProps } = props;
  const direction = useDirection();

  return (
    <AccordionPrimitive.Item
      className={cn(
        'border-b border-border-default/60 last:border-b-0',
        className
      )}
      data-slot="accordion-item"
      {...itemProps}
      style={{ direction }}
    />
  );
}

function AccordionTrigger(props: AccordionPrimitive.Trigger.Props) {
  const { className, children, ...triggerProps } = props;
  const direction = useDirection();

  return (
    <AccordionPrimitive.Header className="flex" style={{ direction }}>
      <AccordionPrimitive.Trigger
        className={cn(
          'group flex flex-1 cursor-pointer items-center justify-between gap-4 rounded-md py-4 text-start font-medium text-sm outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-64',
          className
        )}
        data-slot="accordion-trigger"
        {...triggerProps}
      >
        {children}
        <div className="size-6 rounded-md bg-muted flex items-center justify-center">
          <CaretDownIcon className="pointer-events-none size-4 shrink-0 text-text-secondary transition-transform duration-200 ease-in-out group-data-panel-open:-scale-y-100" />
        </div>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionPanel(props: AccordionPrimitive.Panel.Props) {
  const { className, children, ...panelProps } = props;

  return (
    <AccordionPrimitive.Panel
      className="h-(--accordion-panel-height) overflow-hidden text-muted-foreground text-sm transition-[height] duration-200 ease-in-out data-ending-style:h-0 data-starting-style:h-0"
      data-slot="accordion-panel"
      {...panelProps}
    >
      <div className={cn('pt-0 pb-4', className)}>{children}</div>
    </AccordionPrimitive.Panel>
  );
}

export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionPanel,
  AccordionPanel as AccordionContent
};
