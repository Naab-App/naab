import type { ReactElement } from 'react';

import {
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileDashedIcon,
  FileDocIcon,
  FilePdfIcon,
  FilePptIcon,
  FileTextIcon,
  FileVideoIcon,
  FileXlsIcon,
  FirstAidKitIcon,
  ImageIcon
} from '@phosphor-icons/react';

import type { AttachmentType } from '@/hooks/pages/_app/patient-detail/patient-attachments';

type FileVisualKind =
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

interface AppearanceStyles {
  iconBg: string;
  iconColor: string;
  ring: string;
  badge: string;
}

interface AttachmentAppearanceOptions {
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

const APPEARANCE_BY_KIND: Record<FileVisualKind, AppearanceStyles> = {
  xray: {
    iconBg: 'bg-blue-500/10',
    iconColor: 'text-blue-600',
    ring: 'ring-blue-500/20',
    badge: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  image: {
    iconBg: 'bg-emerald-500/10',
    iconColor: 'text-emerald-600',
    ring: 'ring-emerald-500/20',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  lab_result: {
    iconBg: 'bg-violet-500/10',
    iconColor: 'text-violet-600',
    ring: 'ring-violet-500/20',
    badge: 'bg-violet-50 text-violet-700 border-violet-200'
  },
  pdf: {
    iconBg: 'bg-rose-500/10',
    iconColor: 'text-rose-600',
    ring: 'ring-rose-500/20',
    badge: 'bg-rose-50 text-rose-700 border-rose-200'
  },
  word: {
    iconBg: 'bg-blue-500/10',
    iconColor: 'text-blue-600',
    ring: 'ring-blue-500/20',
    badge: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  spreadsheet: {
    iconBg: 'bg-emerald-500/10',
    iconColor: 'text-emerald-600',
    ring: 'ring-emerald-500/20',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  presentation: {
    iconBg: 'bg-orange-500/10',
    iconColor: 'text-orange-600',
    ring: 'ring-orange-500/20',
    badge: 'bg-orange-50 text-orange-700 border-orange-200'
  },
  archive: {
    iconBg: 'bg-slate-500/10',
    iconColor: 'text-slate-600',
    ring: 'ring-slate-500/20',
    badge: 'bg-slate-50 text-slate-700 border-slate-200'
  },
  audio: {
    iconBg: 'bg-fuchsia-500/10',
    iconColor: 'text-fuchsia-600',
    ring: 'ring-fuchsia-500/20',
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200'
  },
  video: {
    iconBg: 'bg-pink-500/10',
    iconColor: 'text-pink-600',
    ring: 'ring-pink-500/20',
    badge: 'bg-pink-50 text-pink-700 border-pink-200'
  },
  code: {
    iconBg: 'bg-cyan-500/10',
    iconColor: 'text-cyan-600',
    ring: 'ring-cyan-500/20',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200'
  },
  text: {
    iconBg: 'bg-amber-500/10',
    iconColor: 'text-amber-600',
    ring: 'ring-amber-500/20',
    badge: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  generic: {
    iconBg: 'bg-gray-500/10',
    iconColor: 'text-gray-600',
    ring: 'ring-gray-500/20',
    badge: 'bg-gray-50 text-gray-700 border-gray-200'
  }
};

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'bmp',
  'webp',
  'svg',
  'heic',
  'heif',
  'tiff',
  'tif'
]);

const WORD_EXTENSIONS = new Set(['doc', 'docx', 'odt', 'rtf']);
const SPREADSHEET_EXTENSIONS = new Set([
  'xls',
  'xlsx',
  'csv',
  'ods',
  'tsv'
]);
const PRESENTATION_EXTENSIONS = new Set(['ppt', 'pptx', 'odp', 'key']);
const ARCHIVE_EXTENSIONS = new Set([
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
  'bz2',
  'xz'
]);
const AUDIO_EXTENSIONS = new Set([
  'mp3',
  'wav',
  'aac',
  'ogg',
  'm4a',
  'flac'
]);
const VIDEO_EXTENSIONS = new Set([
  'mp4',
  'mov',
  'avi',
  'mkv',
  'webm',
  'wmv',
  'm4v'
]);
const CODE_EXTENSIONS = new Set([
  'js',
  'jsx',
  'ts',
  'tsx',
  'json',
  'xml',
  'yaml',
  'yml',
  'css',
  'html',
  'sql',
  'py',
  'go',
  'java',
  'cs',
  'php',
  'rb',
  'c',
  'cpp',
  'md'
]);
const TEXT_EXTENSIONS = new Set(['txt', 'log', 'ini', 'cfg']);

function normalizeValue(value?: string): string {
  return value?.trim().toLowerCase() ?? '';
}

function extractExtension(fileNameOrExtension?: string): string {
  const normalized = normalizeValue(fileNameOrExtension);
  if (!normalized) return '';

  const lastDot = normalized.lastIndexOf('.');
  return lastDot >= 0 ? normalized.slice(lastDot + 1) : normalized;
}

function includesAny(value: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => value.includes(pattern));
}

function resolveFileKind(options: AttachmentAppearanceOptions): FileVisualKind {
  const mime = normalizeValue(options.contentType);
  const extension =
    extractExtension(options.extension) || extractExtension(options.fileName);
  const type = options.type;

  if (
    type === 'xray' ||
    extension === 'dcm' ||
    extension === 'dicom' ||
    mime.includes('dicom')
  ) {
    return 'xray';
  }

  if (type === 'lab_result') {
    return 'lab_result';
  }

  if (type === 'image' || mime.startsWith('image/') || IMAGE_EXTENSIONS.has(extension)) {
    return 'image';
  }

  if (mime === 'application/pdf' || extension === 'pdf') {
    return 'pdf';
  }

  if (
    WORD_EXTENSIONS.has(extension) ||
    includesAny(mime, [
      'word',
      'wordprocessingml',
      'opendocument.text',
      'rtf'
    ])
  ) {
    return 'word';
  }

  if (
    SPREADSHEET_EXTENSIONS.has(extension) ||
    includesAny(mime, ['excel', 'spreadsheet', 'csv'])
  ) {
    return 'spreadsheet';
  }

  if (
    PRESENTATION_EXTENSIONS.has(extension) ||
    includesAny(mime, ['powerpoint', 'presentation'])
  ) {
    return 'presentation';
  }

  if (
    ARCHIVE_EXTENSIONS.has(extension) ||
    includesAny(mime, ['zip', 'rar', 'compressed', 'archive', 'tar', 'gzip'])
  ) {
    return 'archive';
  }

  if (mime.startsWith('audio/') || AUDIO_EXTENSIONS.has(extension)) {
    return 'audio';
  }

  if (mime.startsWith('video/') || VIDEO_EXTENSIONS.has(extension)) {
    return 'video';
  }

  if (
    CODE_EXTENSIONS.has(extension) ||
    includesAny(mime, ['javascript', 'typescript', 'json', 'xml', 'yaml'])
  ) {
    return 'code';
  }

  if (TEXT_EXTENSIONS.has(extension) || mime.startsWith('text/')) {
    return 'text';
  }

  if (type === 'document') {
    return 'text';
  }

  return 'generic';
}

function getFileIconByKind(kind: FileVisualKind): ReactElement {
  switch (kind) {
    case 'xray':
      return <FirstAidKitIcon className="size-5" weight="duotone" />;
    case 'image':
      return <ImageIcon className="size-5" weight="duotone" />;
    case 'lab_result':
      return <FileTextIcon className="size-5" weight="duotone" />;
    case 'pdf':
      return <FilePdfIcon className="size-5" weight="duotone" />;
    case 'word':
      return <FileDocIcon className="size-5" weight="duotone" />;
    case 'spreadsheet':
      return <FileXlsIcon className="size-5" weight="duotone" />;
    case 'presentation':
      return <FilePptIcon className="size-5" weight="duotone" />;
    case 'archive':
      return <FileArchiveIcon className="size-5" weight="duotone" />;
    case 'audio':
      return <FileAudioIcon className="size-5" weight="duotone" />;
    case 'video':
      return <FileVideoIcon className="size-5" weight="duotone" />;
    case 'code':
      return <FileCodeIcon className="size-5" weight="duotone" />;
    case 'text':
      return <FileTextIcon className="size-5" weight="duotone" />;
    default:
      return <FileDashedIcon className="size-5" weight="duotone" />;
  }
}

export function getAttachmentAppearance(
  options: AttachmentAppearanceOptions
): AttachmentAppearance {
  const kind = resolveFileKind(options);
  const styles = APPEARANCE_BY_KIND[kind];

  return {
    kind,
    icon: getFileIconByKind(kind),
    iconBgClassName: styles.iconBg,
    iconColorClassName: styles.iconColor,
    ringClassName: styles.ring,
    iconClassName: `${styles.iconBg} ${styles.iconColor} ${styles.ring}`,
    badgeClassName: styles.badge
  };
}
