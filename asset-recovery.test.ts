import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

class MockScriptElement {
  constructor(public src = '') {}
}

class MockLinkElement {
  constructor(public href = '') {}
}

interface MockStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

interface MockBrowserContext {
  window: Record<string, unknown>;
  replaceCalls: string[];
  dispatch: (type: string, event: unknown) => void;
}

function getAssetRecoveryScript(): string {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const script = scripts
    .map((match) => match[1])
    .find((value) =>
      value.includes("const assetReloadParamKey = '__asset_reload'")
    );

  if (!script) {
    throw new Error('Asset recovery script was not found in index.html');
  }

  return script;
}

function createSessionStorage(): MockStorage {
  const store = new Map<string, string>();

  return {
    getItem(key) {
      return store.get(key) ?? null;
    },
    setItem(key, value) {
      store.set(key, value);
    },
    removeItem(key) {
      store.delete(key);
    }
  };
}

async function withMockBrowser(
  url: string,
  run: (context: MockBrowserContext) => Promise<void> | void
) {
  const replaceCalls: string[] = [];
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  let currentUrl = new URL(url);

  const sessionStorage = createSessionStorage();
  const window = {
    location: {
      get href() {
        return currentUrl.toString();
      },
      get pathname() {
        return currentUrl.pathname;
      },
      get search() {
        return currentUrl.search;
      },
      get hash() {
        return currentUrl.hash;
      },
      replace(nextUrl: string) {
        replaceCalls.push(nextUrl);
        currentUrl = new URL(nextUrl);
      }
    },
    addEventListener(type: string, handler: (event: unknown) => void) {
      const existingListeners = listeners.get(type) ?? [];
      existingListeners.push(handler);
      listeners.set(type, existingListeners);
    },
    sessionStorage,
    navigator: {
      serviceWorker: {
        getRegistrations: async () => []
      }
    },
    caches: {
      keys: async () => [],
      delete: async () => true
    },
    HTMLScriptElement: MockScriptElement,
    HTMLLinkElement: MockLinkElement
  };

  await run({
    window,
    replaceCalls,
    dispatch(type, event) {
      const handlers = listeners.get(type) ?? [];

      for (const handler of handlers) {
        handler(event);
      }
    }
  });
}

test('legacy root recovery urls are normalized to root before boot', async () => {
  await withMockBrowser('http://localhost:4300/?v=123', async (context) => {
    new Function('window', `with (window) { ${getAssetRecoveryScript()} }`)(
      context.window
    );

    expect(context.replaceCalls).toEqual([
      'http://localhost:4300/?__asset_reload=123'
    ]);
  });
});

test('root asset failures recover into root with the current param key', async () => {
  await withMockBrowser('http://localhost:4300/', async (context) => {
    new Function('window', `with (window) { ${getAssetRecoveryScript()} }`)(
      context.window
    );
    context.dispatch('error', {
      target: new MockScriptElement(
        'http://localhost:4300/assets/index-oldhash.js'
      )
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(context.replaceCalls).toHaveLength(1);

    const recoveryUrl = new URL(context.replaceCalls[0]);

    expect(recoveryUrl.pathname).toBe('/');
    expect(recoveryUrl.searchParams.has('__asset_reload')).toBe(true);
    expect(recoveryUrl.searchParams.has('v')).toBe(false);
  });
});
