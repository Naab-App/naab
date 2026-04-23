import type { AttachmentType } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import type { ReactElement } from 'react';

export type FileVisualKind =
  | 'xray'
  | 'image'
  | 'lab_result'
  | 'pdf'
  | 'word'
  | 'spreadsheet'
  | 'presentation'
  | 'archive'
  | 'audio'
  | 'video'
  | 'code'
  | 'text'
  | 'generic';

export interface AppearanceStyles {
  iconBg: string;
  iconColor: string;
  ring: string;
  badge: string;
}

export interface AttachmentAppearanceOptions {
  type?: AttachmentType;
  contentType?: string;
  fileName?: string;
  extension?: string;
}

export interface AttachmentAppearance {
  kind: FileVisualKind;
  icon: ReactElement;
  iconBgClassName: string;
  iconColorClassName: string;
  ringClassName: string;
  iconClassName: string;
  badgeClassName: string;
}
