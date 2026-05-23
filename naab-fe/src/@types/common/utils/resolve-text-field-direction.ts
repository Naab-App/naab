export type TextDirection = 'ltr' | 'rtl';

export type TextFieldValue =
  | string
  | number
  | readonly string[]
  | null
  | undefined;

export interface ResolveTextFieldDirectionOptions {
  fallbackDirection: TextDirection;
  value?: TextFieldValue;
  placeholder?: string;
  type?: string;
  inputMode?: string;
}

export interface ResolveTextFieldStateOptions {
  value: TextFieldValue;
  ignoreEffectiveDir?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  type?: string;
  inputMode?: string;
}
