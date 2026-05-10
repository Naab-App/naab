export interface LocalizedMessageValues {
  [key: string]: number | string;
}

export interface LocalizedMessage {
  fallback?: string;
  key?: string;
  values?: LocalizedMessageValues;
}
