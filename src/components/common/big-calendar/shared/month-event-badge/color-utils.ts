const HEX_CHANNELS = [1, 3, 5] as const;
const LIGHT_HEX_TARGET = [255, 255, 255] as const;
const DARK_HEX_TARGET = [11, 13, 17] as const;

function mixHex(
  hex: string,
  target: readonly [number, number, number],
  amount: number
): string {
  const channels = HEX_CHANNELS.map((start, index) => {
    const value = parseInt(hex.slice(start, start + 2), 16);
    const mixed = Math.round(value + (target[index] - value) * amount);

    return mixed.toString(16).padStart(2, '0');
  });

  return `#${channels.join('')}`;
}

function lightenHex(hex: string, amount: number): string {
  return mixHex(hex, LIGHT_HEX_TARGET, amount);
}

function darkenHex(hex: string, amount: number): string {
  return mixHex(hex, DARK_HEX_TARGET, amount);
}

export function getDoctorColorStyles(
  doctorColor: string | null,
  isLate: boolean,
  isDark: boolean
): React.CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return {
    color: isDark ? lightenHex(doctorColor, 0.4) : doctorColor,
    backgroundColor: isDark
      ? darkenHex(doctorColor, 0.85)
      : lightenHex(doctorColor, 0.88),
    borderColor: isDark
      ? darkenHex(doctorColor, 0.7)
      : lightenHex(doctorColor, 0.7)
  };
}

export function getIconContainerStyle(
  doctorColor: string | null,
  isLate: boolean,
  isDark: boolean
): React.CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return {
    backgroundColor: isDark
      ? darkenHex(doctorColor, 0.35)
      : lightenHex(doctorColor, 0.2)
  };
}

export function getDragIndicatorStyle(
  doctorColor: string | null,
  isLate: boolean,
  isDark: boolean
): React.CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return {
    borderColor: isDark
      ? darkenHex(doctorColor, 0.5)
      : lightenHex(doctorColor, 0.5)
  };
}
