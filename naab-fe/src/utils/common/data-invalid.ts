export function isDataInvalid(
  props: { 'data-invalid'?: boolean | 'true' | 'false' } | null | undefined
): boolean {
  const value = props?.['data-invalid'];

  return value === true || value === 'true';
}
