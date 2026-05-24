import type {
  AttachmentAppearance,
  AttachmentAppearanceOptions,
  FileVisualKind
} from '@/@types/pages/_app/patient-detail/tab-patient-information/attachment-file-appearance';
import type { Icon } from '@phosphor-icons/react';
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
import {
  ATTACHMENT_APPEARANCE_BY_KIND,
  ATTACHMENT_ARCHIVE_EXTENSIONS,
  ATTACHMENT_AUDIO_EXTENSIONS,
  ATTACHMENT_CODE_EXTENSIONS,
  ATTACHMENT_IMAGE_EXTENSIONS,
  ATTACHMENT_PRESENTATION_EXTENSIONS,
  ATTACHMENT_SPREADSHEET_EXTENSIONS,
  ATTACHMENT_TEXT_EXTENSIONS,
  ATTACHMENT_VIDEO_EXTENSIONS,
  ATTACHMENT_WORD_EXTENSIONS
} from '@/constants/pages/_app/patient-detail/tab-patient-information/attachment-file-appearance';
import { cn } from '@/utils/common/cn';

const ICON_BY_KIND: Record<FileVisualKind, Icon> = {
  xray: FirstAidKitIcon,
  image: ImageIcon,
  lab_result: FileTextIcon,
  pdf: FilePdfIcon,
  word: FileDocIcon,
  spreadsheet: FileXlsIcon,
  presentation: FilePptIcon,
  archive: FileArchiveIcon,
  audio: FileAudioIcon,
  video: FileVideoIcon,
  code: FileCodeIcon,
  text: FileTextIcon,
  generic: FileDashedIcon
};

interface KindContext {
  mime: string;
  ext: string;
  type: AttachmentAppearanceOptions['type'];
}

const KIND_MATCHERS: ReadonlyArray<{
  kind: FileVisualKind;
  test: (ctx: KindContext) => boolean;
}> = [
  {
    kind: 'xray',
    test: ({ mime, ext, type }) =>
      type === 'xray' ||
      ext === 'dcm' ||
      ext === 'dicom' ||
      mime.includes('dicom')
  },
  { kind: 'lab_result', test: ({ type }) => type === 'lab_result' },
  {
    kind: 'image',
    test: ({ mime, ext, type }) =>
      type === 'image' ||
      mime.startsWith('image/') ||
      ATTACHMENT_IMAGE_EXTENSIONS.has(ext)
  },
  {
    kind: 'pdf',
    test: ({ mime, ext }) => mime === 'application/pdf' || ext === 'pdf'
  },
  {
    kind: 'word',
    test: ({ mime, ext }) =>
      ATTACHMENT_WORD_EXTENSIONS.has(ext) ||
      ['word', 'wordprocessingml', 'opendocument.text', 'rtf'].some((part) =>
        mime.includes(part)
      )
  },
  {
    kind: 'spreadsheet',
    test: ({ mime, ext }) =>
      ATTACHMENT_SPREADSHEET_EXTENSIONS.has(ext) ||
      ['excel', 'spreadsheet', 'csv'].some((part) => mime.includes(part))
  },
  {
    kind: 'presentation',
    test: ({ mime, ext }) =>
      ATTACHMENT_PRESENTATION_EXTENSIONS.has(ext) ||
      ['powerpoint', 'presentation'].some((part) => mime.includes(part))
  },
  {
    kind: 'archive',
    test: ({ mime, ext }) =>
      ATTACHMENT_ARCHIVE_EXTENSIONS.has(ext) ||
      ['zip', 'rar', 'compressed', 'archive', 'tar', 'gzip'].some((part) =>
        mime.includes(part)
      )
  },
  {
    kind: 'audio',
    test: ({ mime, ext }) =>
      mime.startsWith('audio/') || ATTACHMENT_AUDIO_EXTENSIONS.has(ext)
  },
  {
    kind: 'video',
    test: ({ mime, ext }) =>
      mime.startsWith('video/') || ATTACHMENT_VIDEO_EXTENSIONS.has(ext)
  },
  {
    kind: 'code',
    test: ({ mime, ext }) =>
      ATTACHMENT_CODE_EXTENSIONS.has(ext) ||
      ['javascript', 'typescript', 'json', 'xml', 'yaml'].some((part) =>
        mime.includes(part)
      )
  },
  {
    kind: 'text',
    test: ({ mime, ext, type }) =>
      type === 'document' ||
      ATTACHMENT_TEXT_EXTENSIONS.has(ext) ||
      mime.startsWith('text/')
  }
];

function fileExtension(fileNameOrExtension?: string): string {
  const normalized = (fileNameOrExtension ?? '').trim().toLowerCase();
  if (!normalized) return '';

  const dotIndex = normalized.lastIndexOf('.');

  return dotIndex >= 0 ? normalized.slice(dotIndex + 1) : normalized;
}

function resolveFileKind(options: AttachmentAppearanceOptions): FileVisualKind {
  const ctx: KindContext = {
    mime: (options.contentType ?? '').trim().toLowerCase(),
    ext:
      fileExtension(options.extension) || fileExtension(options.fileName),
    type: options.type
  };

  return (
    KIND_MATCHERS.find(({ test }) => test(ctx))?.kind ?? 'generic'
  );
}

export function getAttachmentAppearance(
  options: AttachmentAppearanceOptions
): AttachmentAppearance {
  const kind = resolveFileKind(options);
  const styles = ATTACHMENT_APPEARANCE_BY_KIND[kind];
  const KindIcon = ICON_BY_KIND[kind];

  return {
    icon: <KindIcon className="size-5" weight="duotone" />,
    iconClassName: cn(styles.iconBg, styles.iconColor, styles.ring),
    badgeClassName: styles.badge
  };
}
