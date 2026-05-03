import { describe, expect, test } from 'bun:test';

describe('FamilyDialog field layout', () => {
  test('uses the standard labeled input layout', async () => {
    const source = await Bun.file(
      new URL('./family-dialog.tsx', import.meta.url)
    ).text();

    expect(source).toContain('FormLabel');
    expect(source).toContain("t('families.dialog.nameLabel')");
    expect(source).not.toContain("variant: 'ghost'");
  });
});
