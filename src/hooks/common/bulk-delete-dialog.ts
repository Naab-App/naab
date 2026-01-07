import { useBulkDeleteDialogStore } from '@/stores/bulk-delete-dialog';

export type BulkDeleteDialogHook = ReturnType<typeof useBulkDeleteDialog>;

export function useBulkDeleteDialog() {
  const store = useBulkDeleteDialogStore();

  const openDialog = (config: {
    itemCount: number;
    itemName: string;
    onConfirm: () => void;
  }) => {
    store.open(config);
  };

  const closeDialog = () => {
    store.close();
  };

  return {
    isOpen: store.isOpen,
    itemCount: store.itemCount,
    itemName: store.itemName,
    openDialog,
    closeDialog
  };
}
