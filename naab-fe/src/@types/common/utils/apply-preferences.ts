export interface ColorTransitionCoords {
  x: number;
  y: number;
}

export type ForegroundOverride = 'auto' | 'dark' | 'light';

export interface AccentPalette {
  light: {
    primaryLight: string;
    primaryLightActive: string;
    secondary: string;
    secondaryHover: string;
    secondaryActive: string;
    secondaryForeground: string;
    textStatePrimary: string;
  };
  dark: {
    primaryLight: string;
    primaryLightActive: string;
    secondary: string;
    secondaryHover: string;
    secondaryActive: string;
    secondaryForeground: string;
    textStatePrimary: string;
  };
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
}
