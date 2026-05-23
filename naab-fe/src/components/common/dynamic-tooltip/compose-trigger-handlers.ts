import type {
  FocusEvent,
  FocusEventHandler,
  PointerEvent,
  PointerEventHandler
} from 'react';

type CompatibleFocusHandler =
  | FocusEventHandler<HTMLElement>
  | FocusEventHandler<HTMLButtonElement>;

type CompatiblePointerHandler =
  | PointerEventHandler<HTMLElement>
  | PointerEventHandler<HTMLButtonElement>;

function invokeFocusHandler(
  handler: CompatibleFocusHandler | undefined,
  event: FocusEvent<HTMLElement>
) {
  if (handler) {
    handler(event as FocusEvent<HTMLButtonElement>);
  }
}

function invokePointerHandler(
  handler: CompatiblePointerHandler | undefined,
  event: PointerEvent<HTMLElement>
) {
  if (handler) {
    handler(event as PointerEvent<HTMLButtonElement>);
  }
}

export function composeFocusHandlers(
  primary: (event: FocusEvent<HTMLElement>) => void,
  ...secondary: Array<CompatibleFocusHandler | undefined>
) {
  return (event: FocusEvent<HTMLElement>) => {
    primary(event);

    for (const handler of secondary) {
      invokeFocusHandler(handler, event);
    }
  };
}

export function composePointerHandlers(
  primary: (event: PointerEvent<HTMLElement>) => void,
  ...secondary: Array<CompatiblePointerHandler | undefined>
) {
  return (event: PointerEvent<HTMLElement>) => {
    primary(event);

    for (const handler of secondary) {
      invokePointerHandler(handler, event);
    }
  };
}
