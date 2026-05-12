import type { Options } from 'react-scan';

const REACT_SCAN_OPTIONS_STORAGE_KEY = 'react-scan-options';

type ReactScanStartupOptions = Required<
  Pick<Options, 'enabled' | 'showToolbar'>
>;

const DEFAULT_REACT_SCAN_OPTIONS: ReactScanStartupOptions = {
  enabled: true,
  showToolbar: true
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readStoredReactScanOptions(): Record<string, unknown> {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const storedOptions = window.localStorage.getItem(
      REACT_SCAN_OPTIONS_STORAGE_KEY
    );
    const parsedOptions: unknown = storedOptions
      ? JSON.parse(storedOptions)
      : {};

    return isRecord(parsedOptions) ? parsedOptions : {};
  } catch {
    return {};
  }
}

function persistReactScanStartupOptions(
  storedOptions: Record<string, unknown>,
  startupOptions: ReactScanStartupOptions
): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(
      REACT_SCAN_OPTIONS_STORAGE_KEY,
      JSON.stringify({
        ...storedOptions,
        enabled: startupOptions.enabled,
        showToolbar: startupOptions.showToolbar
      })
    );
  } catch {
    void 0;
  }
}

export function getInitialReactScanOptionsInDev(
  defaults = DEFAULT_REACT_SCAN_OPTIONS
): ReactScanStartupOptions {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return defaults;
  }

  const storedOptions = readStoredReactScanOptions();
  const startupOptions: ReactScanStartupOptions = {
    enabled:
      typeof storedOptions.enabled === 'boolean'
        ? storedOptions.enabled
        : defaults.enabled,
    showToolbar:
      typeof storedOptions.showToolbar === 'boolean'
        ? storedOptions.showToolbar
        : defaults.showToolbar
  };

  persistReactScanStartupOptions(storedOptions, startupOptions);

  return startupOptions;
}
