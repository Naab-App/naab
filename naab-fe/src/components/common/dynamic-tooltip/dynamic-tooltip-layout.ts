import type {
  DynamicTooltipAlign,
  DynamicTooltipMotionAxis,
  DynamicTooltipSide
} from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import type {
  ActiveTriggerInfo,
  DynamicTooltipWidthAnchor,
  TooltipLayout
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-internal-types';
import {
  TOOLTIP_HORIZONTAL_CHROME_PX,
  TOOLTIP_VERTICAL_CHROME_PX
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-styles';
import type { TargetAndTransition } from 'motion/react';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getPhysicalSide(
  side: DynamicTooltipSide,
  isRtl: boolean
): Exclude<DynamicTooltipSide, 'inline-start' | 'inline-end'> {
  if (side === 'inline-start') {
    return isRtl ? 'right' : 'left';
  }

  if (side === 'inline-end') {
    return isRtl ? 'left' : 'right';
  }

  return side;
}

export function resolveMotionAxis(
  motionAxis: DynamicTooltipMotionAxis | undefined,
  side: DynamicTooltipSide
): DynamicTooltipMotionAxis {
  if (motionAxis) {
    return motionAxis;
  }

  return side === 'left' ||
    side === 'right' ||
    side === 'inline-start' ||
    side === 'inline-end'
    ? 'vertical'
    : 'horizontal';
}

export function resolveWidthAnchor(
  side: DynamicTooltipSide,
  align: DynamicTooltipAlign,
  isRtl: boolean
): DynamicTooltipWidthAnchor {
  if (align === 'center' || (side !== 'top' && side !== 'bottom')) {
    return 'center';
  }

  if (align === 'start') {
    return isRtl ? 'right' : 'left';
  }

  return isRtl ? 'left' : 'right';
}

function getAnchorAlignedX(props: {
  rect: DOMRect;
  width: number;
  align: DynamicTooltipAlign;
  isRtl: boolean;
  collisionPadding: number;
}): Pick<TooltipLayout, 'left' | 'right'> {
  const viewportWidth = window.innerWidth;
  const minEdge = props.collisionPadding;
  const maxLeft = viewportWidth - props.collisionPadding - props.width;

  if (props.align === 'center') {
    return {
      left: clamp(
        props.rect.left + props.rect.width / 2 - props.width / 2,
        minEdge,
        maxLeft
      )
    };
  }

  const anchorRight =
    (props.align === 'start' && props.isRtl) ||
    (props.align === 'end' && !props.isRtl);

  if (anchorRight) {
    const rightEdge = clamp(
      props.rect.right,
      props.collisionPadding + props.width,
      viewportWidth - props.collisionPadding
    );

    return { right: viewportWidth - rightEdge };
  }

  return {
    left: clamp(props.rect.left, minEdge, maxLeft)
  };
}

function getAnchorAlignedY(props: {
  rect: DOMRect;
  height: number;
  align: DynamicTooltipAlign;
  collisionPadding: number;
}): number {
  const maxTop = window.innerHeight - props.collisionPadding - props.height;

  if (props.align === 'start') {
    return clamp(props.rect.top, props.collisionPadding, maxTop);
  }

  if (props.align === 'end') {
    return clamp(
      props.rect.bottom - props.height,
      props.collisionPadding,
      maxTop
    );
  }

  return clamp(
    props.rect.top + props.rect.height / 2 - props.height / 2,
    props.collisionPadding,
    maxTop
  );
}

export function getTooltipLayout(props: {
  activeTriggerInfo: ActiveTriggerInfo;
  side: DynamicTooltipSide;
  align: DynamicTooltipAlign;
  sideOffset: number;
  collisionPadding: number;
  isRtl: boolean;
}): TooltipLayout {
  const physicalSide = getPhysicalSide(props.side, props.isRtl);
  const width = props.activeTriggerInfo.width + TOOLTIP_HORIZONTAL_CHROME_PX;
  const height = props.activeTriggerInfo.height + TOOLTIP_VERTICAL_CHROME_PX;
  const rect = props.activeTriggerInfo.rect;
  const maxTop = window.innerHeight - props.collisionPadding - height;

  if (physicalSide === 'top' || physicalSide === 'bottom') {
    const top =
      physicalSide === 'top'
        ? rect.top - props.sideOffset - height
        : rect.bottom + props.sideOffset;

    return {
      width,
      height,
      top: clamp(top, props.collisionPadding, maxTop),
      ...getAnchorAlignedX({
        rect,
        width,
        align: props.align,
        isRtl: props.isRtl,
        collisionPadding: props.collisionPadding
      })
    };
  }

  const top = getAnchorAlignedY({
    rect,
    height,
    align: props.align,
    collisionPadding: props.collisionPadding
  });

  if (physicalSide === 'left') {
    const rightEdge = clamp(
      rect.left - props.sideOffset,
      props.collisionPadding + width,
      window.innerWidth - props.collisionPadding
    );

    return {
      width,
      height,
      top,
      right: window.innerWidth - rightEdge
    };
  }

  return {
    width,
    height,
    top,
    left: clamp(
      rect.right + props.sideOffset,
      props.collisionPadding,
      window.innerWidth - props.collisionPadding - width
    )
  };
}

export function getPositionTarget(layout: TooltipLayout): TargetAndTransition {
  const target: TargetAndTransition = {
    top: layout.top,
    width: layout.width,
    height: layout.height
  };

  if (layout.left != null) {
    target.left = layout.left;
  }

  if (layout.right != null) {
    target.right = layout.right;
  }

  return target;
}

export function isElementTarget(target: EventTarget | null): target is Element {
  return target instanceof Element;
}
