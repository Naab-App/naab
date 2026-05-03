import { describe, expect, test } from 'bun:test';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { buildEventRenderSegments } from '@/utils/common/big-calendar-segments';

const event: CalendarEvent = {
  id: 'visit-1',
  startDate: '2026-05-02T08:00:00.000Z',
  endDate: '2026-05-02T09:00:00.000Z',
  patientName: 'Patient',
  color: 'blue',
  description: '',
  user: {
    id: 'doctor-a',
    name: 'Doctor A',
    picturePath: null
  },
  dentistId: 'doctor-a'
};

describe('buildEventRenderSegments', () => {
  test('uses preview dentist id for segment grouping while preserving source event data', () => {
    const previewEvent: CalendarEvent = {
      ...event,
      dentistId: 'doctor-b'
    };
    const segments = buildEventRenderSegments(
      [previewEvent],
      [
        {
          dayKey: '2026-05-02',
          start: new Date('2026-05-02T00:00:00.000Z'),
          end: new Date('2026-05-03T00:00:00.000Z')
        }
      ],
      'UTC',
      new Map([[event.id, event]])
    );

    expect(segments).toHaveLength(1);
    expect(segments[0]?.doctorId).toBe('doctor-b');
    expect(segments[0]?.event).toBe(event);
  });
});
