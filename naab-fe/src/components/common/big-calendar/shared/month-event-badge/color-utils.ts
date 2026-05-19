const HEX_CHANNELS = [1, 3, 5] as const;
const LIGHT_HEX_TARGET = [255, 255, 255] as const;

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

export function getDoctorColorStyles(
  doctorColor: string | null,
  isLate: boolean
): React.CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return {
    color: doctorColor,
    backgroundColor: lightenHex(doctorColor, 0.88),
    borderColor: lightenHex(doctorColor, 0.7)
  };
}

export function getIconContainerStyle(
  doctorColor: string | null,
  isLate: boolean
): React.CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return {
    backgroundColor: lightenHex(doctorColor, 0.2)
  };
}

export function getDragIndicatorStyle(
  doctorColor: string | null,
  isLate: boolean
): React.CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return {
    borderColor: lightenHex(doctorColor, 0.5)
  };
}
