import type { CalendarEvent } from '@/@types/common/big-calendar';
import { endOfDay, startOfDay } from 'date-fns';
import { describe, expect, it } from 'vitest';
import {
  calculateSnappedResizeMinutes,
  calculateSnappedResizeTopMinutes,
  filterEventsByView,
  getMaxResizeEndTime,
  getMinResizeStartTime,
  getVisibleHours
} from '@/utils/common/big-calendar';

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

describe('filterEventsByView', () => {
  it('includes events overlapping the selected doctor day even if they start the previous day', () => {
    const overnight = makeEvent({
      id: 'e1',
      startDate: '2026-02-25T23:00:00.000Z',
      endDate: '2026-02-26T02:00:00.000Z'
    });
    const sameDay = makeEvent({
      id: 'e2',
      startDate: '2026-02-26T08:00:00.000Z',
      endDate: '2026-02-26T09:00:00.000Z'
    });

    const result = filterEventsByView(
      [overnight, sameDay],
      new Date('2026-02-26T00:00:00.000Z'),
      'all',
      'doctor',
      0,
      1,
      'UTC'
    );

    expect(result.map((event) => event.id)).toEqual(['e1', 'e2']);
  });

  it('includes events overlapping a range window even if they start before the first visible day', () => {
    const overnight = makeEvent({
      id: 'e1',
      startDate: '2026-02-25T23:00:00.000Z',
      endDate: '2026-02-26T02:00:00.000Z'
    });

    const result = filterEventsByView(
      [overnight],
      new Date('2026-02-26T00:00:00.000Z'),
      'all',
      'range',
      0,
      2,
      'UTC'
    );

    expect(result.map((event) => event.id)).toEqual(['e1']);
  });
});

describe('cross-midnight resize snapping', () => {
  const start = new Date('2026-02-25T23:00:00.000Z');
  const end = new Date('2026-02-26T02:00:00.000Z');

  it('clamps bottom resize by absolute duration (not same-day minute difference)', () => {
    const delta = calculateSnappedResizeMinutes(-1000, end, start, 60);

    expect(delta).toBe(-175);
  });

  it('clamps top resize by absolute duration (not same-day minute difference)', () => {
    const delta = calculateSnappedResizeTopMinutes(1000, start, end, 60);

    expect(delta).toBe(175);
  });
});

describe('cross-day resize bounds', () => {
  it('supports conflict-only max end bound when boundary mode is none', () => {
    const currentEnd = new Date('2026-02-25T23:00:00.000Z');
    const conflict = makeEvent({
      id: 'other',
      startDate: '2026-02-27T05:00:00.000Z',
      endDate: '2026-02-27T06:00:00.000Z'
    });

    const maxEndNoBoundary = getMaxResizeEndTime(
      [conflict],
      'self',
      'd1',
      undefined,
      currentEnd,
      'none'
    );
    const maxEndDayBoundary = getMaxResizeEndTime(
      [conflict],
      'self',
      'd1',
      undefined,
      currentEnd
    );

    expect(maxEndNoBoundary.toISOString()).toBe(conflict.startDate);
    expect(maxEndDayBoundary.getTime()).toBe(endOfDay(currentEnd).getTime());
    expect(maxEndDayBoundary.getTime()).toBeLessThan(
      new Date(conflict.startDate).getTime()
    );
  });

  it('supports conflict-only min start bound when boundary mode is none', () => {
    const currentStart = new Date('2026-02-26T01:00:00.000Z');
    const conflict = makeEvent({
      id: 'other',
      startDate: '2026-02-24T20:00:00.000Z',
      endDate: '2026-02-24T22:30:00.000Z'
    });

    const minStartNoBoundary = getMinResizeStartTime(
      [conflict],
      'self',
      'd1',
      undefined,
      currentStart,
      'none'
    );
    const minStartDayBoundary = getMinResizeStartTime(
      [conflict],
      'self',
      'd1',
      undefined,
      currentStart
    );

    expect(minStartNoBoundary.toISOString()).toBe(conflict.endDate);
    expect(minStartDayBoundary.getTime()).toBe(
      startOfDay(currentStart).getTime()
    );
    expect(minStartDayBoundary.getTime()).toBeGreaterThan(
      new Date(conflict.endDate).getTime()
    );
  });
});

describe('getVisibleHours', () => {
  it('expands to full day when a filtered event spans multiple days', () => {
    const overnight = makeEvent({
      id: 'e1',
      startDate: '2026-02-25T23:00:00.000Z',
      endDate: '2026-02-26T02:00:00.000Z'
    });

    const result = getVisibleHours({ from: 8, to: 17 }, [overnight], 'UTC');

    expect(result.earliestEventHour).toBe(0);
    expect(result.latestEventHour).toBe(24);
  });
});
