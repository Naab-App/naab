export function formatBytesAsMbLabel(bytes: number) {
  const sizeMb = bytes / 1024 / 1024;

  return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
}
