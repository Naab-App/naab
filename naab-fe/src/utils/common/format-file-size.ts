export function formatBytesAsMbLabel(bytes: number): string {
  return String(Number.parseFloat((bytes / 1024 ** 2).toFixed(1)));
}
