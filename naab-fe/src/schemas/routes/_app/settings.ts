import type { SettingsTab } from '@/@types/pages/_app/settings';
import {
  createSearchValidator,
  optionalEnumSearchParam
} from '@/schemas/common/search-params';

const SETTINGS_TAB_SEARCH_VALUES = [
  'profile',
  'appearance',
  'notifications',
  'security',
  'billing',
  'clinic'
] as const satisfies readonly [SettingsTab, ...SettingsTab[]];

export const settingsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(SETTINGS_TAB_SEARCH_VALUES)
});
