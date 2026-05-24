import * as React from 'react';
import { Slot as SlotPrimitive } from 'radix-ui';
import {
  FloatingListSlabLayer,
  type FloatingSlabState,
  isSlabOverItem
} from '@/components/ui/floating-list-slab';
import { FLOATING_LIST_HIGHLIGHT_ITEM_ATTR } from '@/hooks/common/floating-list-highlight';
import { cn } from '@/utils/common/cn';

const Slot = SlotPrimitive.Root;

const FloatingListHighlightContext =
  React.createContext<FloatingSlabState | null>(null);

interface FloatingListHighlightItemContext {
  isHighlighted: boolean;
}

interface FloatingListHighlightLayerProps {
  slab: FloatingSlabState | null;
  show?: boolean;
  motionKey: string;
  roundedClassName?: string;
  children: React.ReactNode;
}

interface FloatingListHighlightItemProps {
  itemKey: string | number;
  onRequestHighlight: () => void;
  asChild?: boolean;
  className?: string;
  children:
    | React.ReactNode
    | ((context: FloatingListHighlightItemContext) => React.ReactNode);
}

function FloatingListHighlightLayer(props: FloatingListHighlightLayerProps) {
  return (
    <FloatingListHighlightContext.Provider value={props.slab}>
      <FloatingListSlabLayer
        motionKey={props.motionKey}
        roundedClassName={props.roundedClassName}
        show={props.show ?? true}
        slab={props.slab}
      />
      {props.children}
    </FloatingListHighlightContext.Provider>
  );
}

function FloatingListHighlightItem(props: FloatingListHighlightItemProps) {
  const keyStr = String(props.itemKey);
  const isHighlighted = isSlabOverItem(
    React.useContext(FloatingListHighlightContext),
    keyStr
  );
  const Comp = props.asChild ? Slot : 'div';
  const children =
    typeof props.children === 'function'
      ? props.children({ isHighlighted })
      : props.children;

  return (
    <Comp
      {...{ [FLOATING_LIST_HIGHLIGHT_ITEM_ATTR]: keyStr }}
      onPointerEnter={props.onRequestHighlight}
      className={cn(
        !props.asChild && 'relative z-10 w-full rounded-sm transition-none',
        props.className
      )}
    >
      {children}
    </Comp>
  );
}

export { FloatingListHighlightItem, FloatingListHighlightLayer };
