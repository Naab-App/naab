import { describe, expect, test } from 'bun:test';
import {
  resolveDynamicPopoverIsLayerVisible,
  resolveDynamicPopoverState
} from '@/components/ui/dynamic-popover/dynamic-popover-context';

describe('dynamic popover temporary hiding', () => {
  test('hides the active panel while preserving the active panel state', () => {
    const openState = resolveDynamicPopoverState(
      {
        activePanel: 'filters',
        previousPanel: null,
        direction: 0,
        isTemporarilyHidden: false
      },
      { type: 'HIDE_TEMPORARILY' }
    );

    expect(openState.activePanel).toBe('filters');
    expect(openState.isTemporarilyHidden).toBe(true);
    expect(resolveDynamicPopoverIsLayerVisible(openState)).toBe(false);
  });

  test('shows the same active panel after temporary hiding ends', () => {
    const restoredState = resolveDynamicPopoverState(
      {
        activePanel: 'filters',
        previousPanel: null,
        direction: 0,
        isTemporarilyHidden: true
      },
      { type: 'SHOW_TEMPORARILY_HIDDEN' }
    );

    expect(restoredState.activePanel).toBe('filters');
    expect(restoredState.isTemporarilyHidden).toBe(false);
    expect(resolveDynamicPopoverIsLayerVisible(restoredState)).toBe(true);
  });
});
