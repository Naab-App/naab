import { ExportDialog } from '@/components/dialogts/common/export-dialog/export-dialog';
import type { UseExportDialogHook } from '@/hooks/pages/_app/reports/export-dialog';

interface ReportsDialogsProps {
  exportDialog: UseExportDialogHook;
}

export function ReportsDialogs(props: ReportsDialogsProps) {
  return <ExportDialog exportDialog={props.exportDialog} />;
}
