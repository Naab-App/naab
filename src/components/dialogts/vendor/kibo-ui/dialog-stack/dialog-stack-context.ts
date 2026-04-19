import type { Dispatch, SetStateAction } from 'react';
import { createContext } from 'react';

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
