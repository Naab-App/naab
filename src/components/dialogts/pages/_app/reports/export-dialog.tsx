import { FileArrowDownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CardSelect } from '@/components/common/card-select/card-select';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { UseExportDialogHook } from '@/hooks/pages/_app/reports/export-dialog';

interface ExportDialogProps {
  exportDialog: UseExportDialogHook;
}

export function ExportDialog(props: ExportDialogProps) {
  const { t } = useTranslation();

  return (
    <DialogWrapper
      open={props.exportDialog.isOpen}
      onOpenChange={props.exportDialog.closeDialog}
      title={t('reports.exportDialog.title')}
      icon={FileArrowDownIcon}
      isLoading={props.exportDialog.isSubmitting}
      hideFooter
      onEnterSubmit={props.exportDialog.handleSubmit}
      isEnterDisabled={() => props.exportDialog.isSubmitting}
    >
      <div className="flex flex-col gap-y-6">
        <div className="grid gap-5 px-6">
          {!props.exportDialog.hideEntityTypeSelector && (
            <div className="grid gap-2">
              <Label className="text-sm font-medium">
                {t('reports.exportDialog.fields.entityType')}
              </Label>
              <CardSelect
                options={props.exportDialog.entityTypeOptions}
                value={props.exportDialog.entityType}
                onChange={props.exportDialog.setEntityType}
                className="grid gap-2 grid-cols-2"
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label className="text-sm font-medium">
              {t('reports.exportDialog.fields.format')}
            </Label>
            <CardSelect
              options={props.exportDialog.formatOptions}
              value={props.exportDialog.format}
              onChange={props.exportDialog.setFormat}
              className="grid gap-2 grid-cols-2"
            />
          </div>
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="flex-1 grid gap-2">
              <Label className="text-sm font-medium">
                {t('reports.exportDialog.fields.branch')}
              </Label>
              <Select
                value={props.exportDialog.branchId}
                onValueChange={props.exportDialog.setBranchId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={t('reports.exportDialog.placeholders.branch')}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={props.exportDialog.allBranchesValue}>
                    {t('reports.exportDialog.branch.all')}
                  </SelectItem>
                  {(props.exportDialog.branchesQuery.data?.data ?? []).map(
                    (branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 grid gap-2">
              <Label className="text-sm font-medium">
                {t('reports.exportDialog.fields.duration')}
              </Label>
              <Select
                value={props.exportDialog.duration}
                onValueChange={props.exportDialog.handleDurationChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={t(
                      'reports.exportDialog.placeholders.duration'
                    )}
                  />
                </SelectTrigger>
                <SelectContent>
                  {props.exportDialog.durationOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {t(`reports.duration.${option}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={props.exportDialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            variant="primary"
            layout="dialogAction"
            onClick={props.exportDialog.handleSubmit}
            disabled={props.exportDialog.isSubmitting}
          >
            {t('reports.exportDialog.actions.start')}
          </Button>
        </DialogFooter>
      </div>
    </DialogWrapper>
  );
}
