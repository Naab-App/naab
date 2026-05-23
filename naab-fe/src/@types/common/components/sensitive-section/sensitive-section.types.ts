export interface SensitiveNumbersState {
  hideByDefault: boolean;
  isHidden: boolean;
  toggle: () => void;
  show: () => void;
  hide: () => void;
}
