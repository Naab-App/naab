import type { DynamicTooltipHandle } from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import type {
  DynamicTooltipController,
  InternalDynamicTooltipHandle
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-internal-types';

class DynamicTooltipHandleImpl implements InternalDynamicTooltipHandle {
  private controller: DynamicTooltipController | null = null;
  private openState = false;

  open(triggerId?: string) {
    this.openState = true;
    this.controller?.open(triggerId);
  }

  close() {
    this.openState = false;
    this.controller?.close();
  }

  get isOpen() {
    return this.controller?.isOpen() ?? this.openState;
  }

  setController(controller: DynamicTooltipController | null) {
    this.controller = controller;
    this.openState = controller?.isOpen() ?? false;
  }
}

export function createDynamicTooltipHandle(): DynamicTooltipHandle {
  return new DynamicTooltipHandleImpl();
}

export function isInternalDynamicTooltipHandle(
  handle: DynamicTooltipHandle
): handle is InternalDynamicTooltipHandle {
  return 'setController' in handle;
}
