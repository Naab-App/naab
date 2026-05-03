import { describe, expect, test } from 'bun:test';
import { resolveRetainedFamilyHeadPatientId } from './family-member-head';

describe('FamilyDetailsDialog height transition', () => {
  test('only enables height animation around member mutations', async () => {
    const source = await Bun.file(
      new URL('./family-details-dialog.tsx', import.meta.url)
    ).text();

    expect(source).toContain('useLayoutEffect');
    expect(source).toContain('isMemberHeightAnimating');
    expect(source).toContain('setIsMemberHeightAnimating(true)');
    expect(source).toContain(
      "isHeightTransitionEnabled && 'transition-[height] duration-300 ease-out'"
    );
    expect(source).not.toContain('heightTransitionFamilyId');
  });
});

describe('FamilyDetailsDialog add member picker', () => {
  test('uses a single patient list query instead of prefetching every patient detail', async () => {
    const source = await Bun.file(
      new URL('./family-details-dialog.tsx', import.meta.url)
    ).text();

    expect(source).toContain('patientsHooks.useGetPatients(');
    expect(source).not.toContain('patientsHooks.useGetPatientsSummary(');
    expect(source).not.toContain('patientItems.map(async (item)');
    expect(source).not.toContain('convexApi.patients.get');
  });

  test('uses shared floating list navigation for patient option hover and keyboard control', async () => {
    const source = await Bun.file(
      new URL('./family-details-dialog.tsx', import.meta.url)
    ).text();

    expect(source).toContain('useDropdownListNavigation<FamilyCandidatePatient>');
    expect(source).toContain('FloatingListHighlightLayer');
    expect(source).toContain('FloatingListHighlightItem');
    expect(source).toContain('patientPickerNavigation.handleKeyDown');
    expect(source).not.toContain('hover:bg-secondary/40');
  });
});

describe('resolveRetainedFamilyHeadPatientId', () => {
  test('keeps the existing head only when it remains a member', () => {
    expect(
      resolveRetainedFamilyHeadPatientId(['member-1', 'member-2'], 'member-2')
    ).toBe('member-2');
  });

  test('clears stale or removed heads before member updates', () => {
    expect(
      resolveRetainedFamilyHeadPatientId(['member-1', 'member-2'], 'member-3')
    ).toBeNull();
    expect(resolveRetainedFamilyHeadPatientId(['member-1'], null)).toBeNull();
  });
});
