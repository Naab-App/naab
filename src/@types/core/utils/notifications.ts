import type { NotificationResponse } from '@/lib/convex/data/notifications';
import type { TFunction } from 'i18next';

export interface NotificationCopyOptions {
  language: string;
  t: TFunction;
}

export interface NotificationCopy {
  title: string;
  body: string | null;
}

export type NotificationMetadataRecord = NonNullable<
  NotificationResponse['metadata']
>;
