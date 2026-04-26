const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

interface FormatLocalizedFileSizeOptions {
  decimals?: number;
  emptyValue?: string;
  trimTrailingZeros?: boolean;
}

export function formatLocalizedFileSize(
  bytes: number | null | undefined,
  t: (key: string) => string,
  {
    decimals = 1,
    emptyValue = `0 ${t('common.fileSize.B')}`,
    trimTrailingZeros = true
  }: FormatLocalizedFileSizeOptions = {}
): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes <= 0) {
    return emptyValue;
  }

  const unitIndex = Math.min(
    Math.floor(Math.log2(bytes) / 10),
    FILE_SIZE_UNITS.length - 1
  );
  const size = (bytes / 1024 ** unitIndex).toFixed(
    unitIndex === 0 ? 0 : Math.max(0, decimals)
  );
  const formattedSize = trimTrailingZeros ? `${Number.parseFloat(size)}` : size;

  return `${formattedSize} ${t(`common.fileSize.${FILE_SIZE_UNITS[unitIndex]}`)}`;
}
