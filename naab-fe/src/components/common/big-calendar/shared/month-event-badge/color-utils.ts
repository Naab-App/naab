import type { CSSProperties } from 'react';
import type { Rgb } from '@/@types/common/utils/accessible-accent-text';
import {
  mixSrgb,
  parseHexColor,
  rgbToHex
} from '@/utils/common/accessible-accent-text';

const WHITE: Rgb = { r: 255, g: 255, b: 255 };

function lighten(hex: string, amount: number): string {
  const base = parseHexColor(hex);
  return base ? rgbToHex(mixSrgb(base, WHITE, amount)) : hex;
}

function doctorStyles(
  doctorColor: string | null,
  isLate: boolean,
  pick: (hex: string) => CSSProperties
): CSSProperties | undefined {
  if (isLate || !doctorColor) return undefined;

  return pick(doctorColor);
}

export function getDoctorColorStyles(
  doctorColor: string | null,
  isLate: boolean
): CSSProperties | undefined {
  return doctorStyles(doctorColor, isLate, (hex) => ({
    color: hex,
    backgroundColor: lighten(hex, 0.88),
    borderColor: lighten(hex, 0.7)
  }));
}

export function getIconContainerStyle(
  doctorColor: string | null,
  isLate: boolean
): CSSProperties | undefined {
  return doctorStyles(doctorColor, isLate, (hex) => ({
    backgroundColor: lighten(hex, 0.2)
  }));
}

export function getDragIndicatorStyle(
  doctorColor: string | null,
  isLate: boolean
): CSSProperties | undefined {
  return doctorStyles(doctorColor, isLate, (hex) => ({
    borderColor: lighten(hex, 0.5)
  }));
}
