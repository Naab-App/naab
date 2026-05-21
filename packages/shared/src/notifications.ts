export const NOTIFICATION_TYPES = [
  'visit_assigned',
  'visit_shifted',
  'visits_bulk_shifted',
  'visit_cancelled_by_other',
  'visit_no_show_by_other',
  'payment_received',
  'export_ready',
  'trial_ending',
  'plan_changed',
  'staff_added',
  'staff_removed',
  'clinic_invited'
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_I18N_TYPE_KEYS: Partial<
  Record<NotificationType, string>
> = {
  visit_assigned: 'visitAssigned',
  visit_shifted: 'visitShifted',
  visit_cancelled_by_other: 'visitCancelledByOther',
  visit_no_show_by_other: 'visitNoShowByOther',
  staff_added: 'staffAdded',
  staff_removed: 'staffRemoved',
  export_ready: 'exportReady',
  trial_ending: 'trialEnding',
  plan_changed: 'planChanged',
  payment_received: 'paymentReceived',
  visits_bulk_shifted: 'visitsBulkShifted',
  clinic_invited: 'clinicInvited'
};

export function notificationI18nTypeKey(type: string): string {
  const mapped = NOTIFICATION_I18N_TYPE_KEYS[type as NotificationType];

  return mapped ?? type;
}
