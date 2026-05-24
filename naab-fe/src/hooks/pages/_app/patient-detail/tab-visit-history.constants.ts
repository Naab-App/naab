export const TAB_VISIT_HISTORY_DOCTOR_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#be185d',
  '#16a34a',
  '#ea580c',
  '#2563eb'
] as const;

export const TAB_VISIT_HISTORY_DEFAULT_DURATION_MINUTES = 15;

export function tabVisitHistoryDoctorColor(index: number): string {
  return TAB_VISIT_HISTORY_DOCTOR_COLORS[
    index % TAB_VISIT_HISTORY_DOCTOR_COLORS.length
  ];
}
