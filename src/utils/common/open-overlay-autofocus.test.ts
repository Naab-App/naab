import { afterEach, describe, expect, test } from 'bun:test';
import { handleOpenOverlayAutoFocus } from '@/utils/common/open-overlay-autofocus';

class FakeTextInput {
  ownerDocument = {
    activeElement: null as unknown
  };
  tabIndex = 0;
  type = 'text';
  value = '';
  focusCount = 0;
  focusSticksOnFirstAttempt = false;

  matches() {
    return false;
  }

  hasAttribute() {
    return false;
  }

  focus() {
    this.focusCount += 1;

    if (this.focusSticksOnFirstAttempt || this.focusCount > 1) {
      this.ownerDocument.activeElement = this;
    }
  }

  setSelectionRange() {}
}

function createAutoFocusEvent(currentTarget: unknown) {
  let defaultPrevented = false;

  return {
    currentTarget,
    get defaultPrevented() {
      return defaultPrevented;
    },
    preventDefault() {
      defaultPrevented = true;
    }
  } as Event;
}

describe('handleOpenOverlayAutoFocus', () => {
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
  const originalWindow = globalThis.window;
  const originalHtmlInputElement = globalThis.HTMLInputElement;
  const originalHtmlTextAreaElement = globalThis.HTMLTextAreaElement;

  afterEach(() => {
    globalThis.requestAnimationFrame = originalRequestAnimationFrame;
    globalThis.window = originalWindow;
    globalThis.HTMLInputElement = originalHtmlInputElement;
    globalThis.HTMLTextAreaElement = originalHtmlTextAreaElement;
  });

  test('does not focus by default when pointer heuristics reject autofocus', () => {
    const input = new FakeTextInput();
    const container = {
      querySelectorAll: () => [input],
      contains: (element: unknown) => element === input
    };

    globalThis.window = {
      matchMedia: (query: string) =>
        ({
          matches: query === '(any-pointer: coarse)'
        }) as MediaQueryList
    } as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container));

    expect(input.focusCount).toBe(0);
    expect(input.ownerDocument.activeElement).toBeNull();
  });

  test('can ignore pointer heuristics for desktop dialog autofocus', () => {
    const animationCallbacks: FrameRequestCallback[] = [];
    const input = new FakeTextInput();
    const container = {
      querySelectorAll: () => [input],
      contains: (element: unknown) => element === input
    };

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      animationCallbacks.push(callback);

      return animationCallbacks.length;
    }) as typeof requestAnimationFrame;
    globalThis.window = {
      matchMedia: (query: string) =>
        ({
          matches: query === '(any-pointer: coarse)'
        }) as MediaQueryList,
      setTimeout: (callback: () => void) => {
        callback();

        return 0;
      }
    } as unknown as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container), undefined, {
      ignoreCanAutoFocus: true
    });

    while (animationCallbacks.length > 0) {
      const callback = animationCallbacks.shift();
      callback?.(0);
    }

    expect(input.focusCount).toBe(2);
    expect(input.ownerDocument.activeElement).toBe(input);
  });

  test('retries focusing the first input when immediate dialog focus does not stick', () => {
    const animationCallbacks: FrameRequestCallback[] = [];
    const input = new FakeTextInput();
    const container = {
      querySelectorAll: () => [input],
      contains: (element: unknown) => element === input
    };

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      animationCallbacks.push(callback);

      return animationCallbacks.length;
    }) as typeof requestAnimationFrame;
    globalThis.window = {
      setTimeout: (callback: () => void) => {
        callback();

        return 0;
      }
    } as unknown as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container));

    while (animationCallbacks.length > 0) {
      const callback = animationCallbacks.shift();
      callback?.(0);
    }

    expect(input.focusCount).toBe(2);
    expect(input.ownerDocument.activeElement).toBe(input);
  });

  test('does not retry focus when focus moved elsewhere in the overlay', () => {
    const animationCallbacks: FrameRequestCallback[] = [];
    const input = new FakeTextInput();
    const focusedButton = {};
    const container = {
      querySelectorAll: () => [input],
      contains: (element: unknown) => element === input || element === focusedButton
    };

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      animationCallbacks.push(callback);

      return animationCallbacks.length;
    }) as typeof requestAnimationFrame;
    globalThis.window = {
      setTimeout: (callback: () => void) => {
        callback();

        return 0;
      }
    } as unknown as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container));
    input.ownerDocument.activeElement = focusedButton;

    while (animationCallbacks.length > 0) {
      const callback = animationCallbacks.shift();
      callback?.(0);
    }

    expect(input.focusCount).toBe(1);
    expect(input.ownerDocument.activeElement).toBe(focusedButton);
  });

  test('retries focus when the dialog content itself receives fallback focus', () => {
    const animationCallbacks: FrameRequestCallback[] = [];
    const input = new FakeTextInput();
    const container = {
      querySelectorAll: () => [input],
      contains: (element: unknown) => element === input || element === container
    };

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      animationCallbacks.push(callback);

      return animationCallbacks.length;
    }) as typeof requestAnimationFrame;
    globalThis.window = {
      setTimeout: (callback: () => void) => {
        callback();

        return 0;
      }
    } as unknown as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container));
    input.ownerDocument.activeElement = container;

    while (animationCallbacks.length > 0) {
      const callback = animationCallbacks.shift();
      callback?.(0);
    }

    expect(input.focusCount).toBe(2);
    expect(input.ownerDocument.activeElement).toBe(input);
  });

  test('focuses a late-rendered input when only the dialog content has fallback focus', () => {
    const animationCallbacks: FrameRequestCallback[] = [];
    const input = new FakeTextInput();
    input.focusSticksOnFirstAttempt = true;
    let queryCount = 0;
    const container = {
      querySelectorAll: () => {
        queryCount += 1;

        return queryCount === 1 ? [] : [input];
      },
      contains: (element: unknown) => element === input || element === container
    };

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      animationCallbacks.push(callback);

      return animationCallbacks.length;
    }) as typeof requestAnimationFrame;
    globalThis.window = {
      setTimeout: (callback: () => void) => {
        callback();

        return 0;
      }
    } as unknown as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container));
    input.ownerDocument.activeElement = container;

    while (animationCallbacks.length > 0) {
      const callback = animationCallbacks.shift();
      callback?.(0);
    }

    expect(input.focusCount).toBe(1);
    expect(input.ownerDocument.activeElement).toBe(input);
  });

  test('does not focus a late-rendered input when focus moved elsewhere in the overlay', () => {
    const animationCallbacks: FrameRequestCallback[] = [];
    const input = new FakeTextInput();
    const focusedButton = {};
    let queryCount = 0;
    const container = {
      querySelectorAll: () => {
        queryCount += 1;

        return queryCount === 1 ? [] : [input];
      },
      contains: (element: unknown) => element === input || element === focusedButton
    };

    globalThis.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      animationCallbacks.push(callback);

      return animationCallbacks.length;
    }) as typeof requestAnimationFrame;
    globalThis.window = {
      setTimeout: (callback: () => void) => {
        callback();

        return 0;
      }
    } as unknown as Window & typeof globalThis;
    globalThis.HTMLInputElement = FakeTextInput as unknown as typeof HTMLInputElement;
    globalThis.HTMLTextAreaElement =
      FakeTextInput as unknown as typeof HTMLTextAreaElement;

    handleOpenOverlayAutoFocus(createAutoFocusEvent(container));
    input.ownerDocument.activeElement = focusedButton;

    while (animationCallbacks.length > 0) {
      const callback = animationCallbacks.shift();
      callback?.(0);
    }

    expect(input.focusCount).toBe(0);
    expect(input.ownerDocument.activeElement).toBe(focusedButton);
  });
});
