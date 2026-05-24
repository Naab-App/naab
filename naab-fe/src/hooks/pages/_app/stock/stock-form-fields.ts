export function parseNullableFloatInput(value: string): number | null {
  return value === '' ? null : Number.parseFloat(value);
}

export function parseNullableIntInput(value: string): number | null {
  return value === '' ? null : Number.parseInt(value, 10);
}
