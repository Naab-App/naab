import type { Dispatch, SetStateAction } from 'react';
import { createContext } from 'react';

export const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

export const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

export interface DialogStackContextType {
  dialogId: string;
  activeIndex: number;
  setActiveIndex: Dispatch<SetStateAction<number>>;
  totalDialogs: number;
  setTotalDialogs: Dispatch<SetStateAction<number>>;
  heights: number[];
  setHeight: (index: number, height: number) => void;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  clickable: boolean;
  onOverlayBack?: (activeIndex: number) => void;
}

export interface DialogStackChildProps {
  index?: number;
}

const noopSetState = <T>(_value: SetStateAction<T>) => {};
const noopSetHeight = (_index: number, _height: number) => {};

export const DialogStackContext = createContext<DialogStackContextType>({
  dialogId: '',
  activeIndex: 0,
  setActiveIndex: noopSetState<number>,
  totalDialogs: 0,
  setTotalDialogs: noopSetState<number>,
  heights: [],
  setHeight: noopSetHeight,
  isOpen: false,
  setIsOpen: noopSetState<boolean>,
  clickable: false,
  onOverlayBack: undefined
});
