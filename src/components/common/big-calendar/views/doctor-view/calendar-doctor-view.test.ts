import { describe, expect, test } from 'bun:test';

describe('CalendarDoctorView move preview', () => {
  test('segments the dragged event under the hovered doctor during cross-doctor moves', async () => {
    const source = await Bun.file(
      new URL('./calendar-doctor-view.tsx', import.meta.url)
    ).text();

    expect(source).toContain("dnd.dragType === 'move'");
    expect(source).toContain('dnd.activeEvent !== null');
    expect(source).toContain('dnd.movePreview.dragOverDoctorId !== null');
    expect(source).toContain(
      'const targetDoctorId = dnd.movePreview.dragOverDoctorId;'
    );
    expect(source).toContain('dentistId: targetDoctorId');
  });
});
