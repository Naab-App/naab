import type {
  AppearanceStyles,
  FileVisualKind
} from '@/@types/pages/_app/patient-detail/tab-patient-information/attachment-file-appearance';

export const ATTACHMENT_APPEARANCE_BY_KIND: Record<
  FileVisualKind,
  AppearanceStyles
> = {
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

export const ATTACHMENT_IMAGE_EXTENSIONS = new Set([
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

export const ATTACHMENT_WORD_EXTENSIONS = new Set([
  'doc',
  'docx',
  'odt',
  'rtf'
]);

export const ATTACHMENT_SPREADSHEET_EXTENSIONS = new Set([
  'xls',
  'xlsx',
  'csv',
  'ods',
  'tsv'
]);

export const ATTACHMENT_PRESENTATION_EXTENSIONS = new Set([
  'ppt',
  'pptx',
  'odp',
  'key'
]);

export const ATTACHMENT_ARCHIVE_EXTENSIONS = new Set([
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
  'bz2',
  'xz'
]);

export const ATTACHMENT_AUDIO_EXTENSIONS = new Set([
  'mp3',
  'wav',
  'aac',
  'ogg',
  'm4a',
  'flac'
]);

export const ATTACHMENT_VIDEO_EXTENSIONS = new Set([
  'mp4',
  'mov',
  'avi',
  'mkv',
  'webm',
  'wmv',
  'm4v'
]);

export const ATTACHMENT_CODE_EXTENSIONS = new Set([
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

export const ATTACHMENT_TEXT_EXTENSIONS = new Set(['txt', 'log', 'ini', 'cfg']);
