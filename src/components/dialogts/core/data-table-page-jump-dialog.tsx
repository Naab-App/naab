import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { useDataTablePageJumpDialog } from '@/hooks/core/data-table-page-jump-dialog';

export function DataTablePageJumpDialog() {
  const dataTablePageJumpDialog = useDataTablePageJumpDialog();

  return (
    <DialogWrapper
      open={dataTablePageJumpDialog.isOpen}
      onOpenChange={dataTablePageJumpDialog.handleOpenChange}
      title={dataTablePageJumpDialog.title}
      showHeader={false}
      showCloseButton={false}
      hideFooter={true}
      maxWidth="md:max-w-[220px]"
      bodyClassName="py-4"
    >
      <form
        onSubmit={dataTablePageJumpDialog.handleSubmit}
        className="px-4"
      >
        <Input
          ref={dataTablePageJumpDialog.inputRef}
          type="number"
          inputMode="numeric"
          min={1}
          max={dataTablePageJumpDialog.maxPage}
          step={1}
          required
          autoComplete="off"
          autoFocus
          value={dataTablePageJumpDialog.value}
          placeholder={dataTablePageJumpDialog.placeholder}
          onChange={dataTablePageJumpDialog.handleInputChange}
        />
      </form>
    </DialogWrapper>
  );
}
