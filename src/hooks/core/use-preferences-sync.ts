export function usePreferencesSync() {
  return { syncPreferences: () => Promise.resolve() };
}
