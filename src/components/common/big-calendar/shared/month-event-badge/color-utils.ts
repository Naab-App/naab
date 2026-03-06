export function lightenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.round(r + (255 - r) * amount);
  const lg = Math.round(g + (255 - g) * amount);
  const lb = Math.round(b + (255 - b) * amount);

  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

export function darkenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = Math.round(r + (11 - r) * amount);
  const dg = Math.round(g + (13 - g) * amount);
  const db = Math.round(b + (17 - b) * amount);

  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`;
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
