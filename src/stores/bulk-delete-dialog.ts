import { create } from 'zustand';

interface BulkDeleteDialogConfig {
  itemCount: number;
  itemName: string;
  onConfirm: () => void;
}

interface BulkDeleteDialogState {
  isOpen: boolean;
  itemCount: number;
  itemName: string;
  onConfirm: (() => void) | null;
  open: (config: BulkDeleteDialogConfig) => void;
  close: () => void;
}

export const useBulkDeleteDialogStore = create<BulkDeleteDialogState>((set) => ({
  isOpen: false,
  itemCount: 0,
  itemName: '',
  onConfirm: null,
  open: (config) =>
    set({
      isOpen: true,
      itemCount: config.itemCount,
      itemName: config.itemName,
      onConfirm: config.onConfirm
    }),
  close: () =>
    set({
      isOpen: false,
      itemCount: 0,
      itemName: '',
      onConfirm: null
    })
}));
