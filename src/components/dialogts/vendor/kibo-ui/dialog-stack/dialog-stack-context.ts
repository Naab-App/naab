import type { SetStateAction } from 'react';
import { createContext } from 'react';
import type { DialogStackContextType } from '@/@types/common/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';

export type { DialogStackContextType } from '@/@types/common/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';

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
