import { isPatientAttachmentImageFile } from '@/utils/common/patient-attachment-upload';

const IMAGE_EXTENSION_BY_SUBTYPE: Record<string, string> = {
  jpeg: 'jpg',
  jpg: 'jpg',
  tiff: 'tif',
  tif: 'tif'
};

function extensionFromImageMime(mimeType: string): string {
  const mime = mimeType.trim().toLowerCase();
  if (!mime.startsWith('image/')) {
    return 'png';
  }

  const subtype = mime.slice(6).split('+')[0];

  return IMAGE_EXTENSION_BY_SUBTYPE[subtype] ?? subtype;
}

export function getClipboardImageFiles(
  clipboardData: DataTransfer | null | undefined
): File[] {
  if (!clipboardData) {
    return [];
  }

  const fromItems = Array.from(clipboardData.items)
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter(
      (file): file is File => file != null && isPatientAttachmentImageFile(file)
    );

  if (fromItems.length > 0) {
    return fromItems;
  }

  return Array.from(clipboardData.files).filter(isPatientAttachmentImageFile);
}

export function getPastedImageFileName(file: File, index: number): string {
  const name = file.name.trim();
  if (name) {
    return name;
  }

  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const suffix = index > 0 ? `-${index + 1}` : '';

  return `pasted-image-${stamp}${suffix}.${extensionFromImageMime(file.type)}`;
}
