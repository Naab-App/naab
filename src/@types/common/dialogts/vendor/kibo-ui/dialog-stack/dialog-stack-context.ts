import type { Dispatch, SetStateAction } from 'react';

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
