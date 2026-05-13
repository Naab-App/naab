import { afterEach, describe, expect, test } from 'bun:test';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  hasOpenCommandPaletteBlockingOverlayInDom,
  requestOpenCommandPalette
} from '@/utils/core/command-palette-open';

interface FakeOverlayOptions {
  closestCommandPaletteRoot?: boolean;
  rectCount?: number;
  visibility?: string;
  pointerEvents?: string;
}

interface FakeOverlayElement {
  closest: (selector: string) => unknown;
  getClientRects: () => Array<unknown>;
  __visibility: string;
  __pointerEvents: string;
}

const originalDocument = globalThis.document;
const originalWindow = globalThis.window;

function resetDialogsStore() {
  useDialogsStore.setState({
    openDialogs: new Map(),
    registeredDialogs: new Map(),
    submitHandlers: new Map(),
    isEnterPressed: false,
    activeToastLayerId: null,
    toastLayerSequence: 0
  });
}

function createFakeOverlay(options: FakeOverlayOptions = {}) {
  const element: FakeOverlayElement = {
    closest: (selector) =>
      options.closestCommandPaletteRoot &&
      selector === '[data-dms-command-palette-root="true"]'
        ? element
        : null,
    getClientRects: () => Array.from({ length: options.rectCount ?? 1 }),
    __visibility: options.visibility ?? 'visible',
    __pointerEvents: options.pointerEvents ?? 'auto'
  };

  return element;
}

function installFakeDom(overlays: FakeOverlayElement[]) {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      querySelectorAll: () => overlays
    } as unknown as Document
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      getComputedStyle: (element: FakeOverlayElement) => ({
        visibility: element.__visibility,
        pointerEvents: element.__pointerEvents
      })
    } as unknown as Window & typeof globalThis
  });
}

afterEach(() => {
  resetDialogsStore();
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: originalDocument
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: originalWindow
  });
});

describe('command palette open guard', () => {
  test('does not block when no matching overlays are visible', () => {
    installFakeDom([]);

    expect(hasOpenCommandPaletteBlockingOverlayInDom()).toBe(false);
  });

  test('blocks while a visible floating overlay is present', () => {
    installFakeDom([createFakeOverlay()]);

    expect(hasOpenCommandPaletteBlockingOverlayInDom()).toBe(true);
  });

  test('ignores overlays inside the command palette itself', () => {
    installFakeDom([createFakeOverlay({ closestCommandPaletteRoot: true })]);

    expect(hasOpenCommandPaletteBlockingOverlayInDom()).toBe(false);
  });

  test('does not open while another dialog is already open', () => {
    installFakeDom([]);
    useDialogsStore.getState().open('keyboardShortcuts');

    expect(requestOpenCommandPalette()).toBe(false);
    expect(useDialogsStore.getState().isOpen('commandPalette')).toBe(false);
  });

  test('does not open while a blocking overlay is visible', () => {
    installFakeDom([createFakeOverlay()]);

    expect(requestOpenCommandPalette({ initialQuery: 'a' })).toBe(false);
    expect(useDialogsStore.getState().isOpen('commandPalette')).toBe(false);
  });

  test('opens with options when there are no dialog or overlay blockers', () => {
    installFakeDom([]);

    expect(requestOpenCommandPalette({ initialQuery: 'a' })).toBe(true);
    expect(useDialogsStore.getState().isOpen('commandPalette')).toBe(true);
    expect(useDialogsStore.getState().getData('commandPalette')).toEqual({
      initialQuery: 'a'
    });
  });
});
