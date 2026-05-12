import {
  createSearchValidator,
  optionalEnumSearchParam
} from '@/schemas/common/search-params';

export const settingsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam([
    'profile',
    'clinic',
    'appearance',
    'notifications',
    'security',
    'billing',
    'aiAssistant'
  ])
});
