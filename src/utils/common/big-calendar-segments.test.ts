import type { CalendarEvent } from '@/@types/common/big-calendar';
import { describe, expect, it } from 'vitest';
import {
  buildDayWindowsForDates,
  buildEventRenderSegments
} from '@/utils/common/big-calendar-segments';

function makeEvent(
  overrides: Partial<CalendarEvent> &
    Pick<CalendarEvent, 'id' | 'startDate' | 'endDate'>
): CalendarEvent {
  return {
    id: overrides.id,
    startDate: overrides.startDate,
    endDate: overrides.endDate,
    patientName: overrides.patientName ?? 'Patient',
    color: overrides.color ?? 'blue',
    description: overrides.description ?? '',
    user: overrides.user ?? { id: 'u1', name: 'Dr', picturePath: null },
    title: overrides.title ?? 'Appointment',
    dentistId: overrides.dentistId ?? 'd1'
  };
}

describe('buildEventRenderSegments', () => {
  it('splits a cross-midnight event into two day segments', () => {
    const event = makeEvent({
      id: 'e1',
      startDate: '2026-02-25T23:00:00.000Z',
      endDate: '2026-02-26T02:00:00.000Z'
    });
    const dayWindows = buildDayWindowsForDates(
      [
        new Date('2026-02-25T00:00:00.000Z'),
        new Date('2026-02-26T00:00:00.000Z')
      ],
      'UTC'
    );

    const segments = buildEventRenderSegments([event], dayWindows, 'UTC');

    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({
      dayKey: '2026-02-25',
      startMinutes: 23 * 60,
      endMinutes: 24 * 60,
      isStartSegment: true,
      isEndSegment: false
    });
    expect(segments[1]).toMatchObject({
      dayKey: '2026-02-26',
      startMinutes: 0,
      endMinutes: 2 * 60,
      isStartSegment: false,
      isEndSegment: true
    });
  });

  it('does not create a zero-length next-day segment for midnight end', () => {
    const event = makeEvent({
      id: 'e2',
      startDate: '2026-02-25T23:00:00.000Z',
      endDate: '2026-02-26T00:00:00.000Z'
    });
    const dayWindows = buildDayWindowsForDates(
      [
        new Date('2026-02-25T00:00:00.000Z'),
        new Date('2026-02-26T00:00:00.000Z')
      ],
      'UTC'
    );

    const segments = buildEventRenderSegments([event], dayWindows, 'UTC');

    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({
      dayKey: '2026-02-25',
      startMinutes: 23 * 60,
      endMinutes: 24 * 60,
      isStartSegment: true,
      isEndSegment: true
    });
  });

  it('creates one segment per intersecting visible day for multi-day spans', () => {
    const event = makeEvent({
      id: 'e3',
      startDate: '2026-02-24T10:00:00.000Z',
      endDate: '2026-02-27T03:30:00.000Z'
    });
    const dayWindows = buildDayWindowsForDates(
      [
        new Date('2026-02-24T00:00:00.000Z'),
        new Date('2026-02-25T00:00:00.000Z'),
        new Date('2026-02-26T00:00:00.000Z'),
        new Date('2026-02-27T00:00:00.000Z')
      ],
      'UTC'
    );

    const segments = buildEventRenderSegments([event], dayWindows, 'UTC');

    expect(segments.map((segment) => segment.dayKey)).toEqual([
      '2026-02-24',
      '2026-02-25',
      '2026-02-26',
      '2026-02-27'
    ]);
    expect(segments[1]).toMatchObject({ startMinutes: 0, endMinutes: 1440 });
    expect(segments[2]).toMatchObject({ startMinutes: 0, endMinutes: 1440 });
  });
});
