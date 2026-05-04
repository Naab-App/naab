import { useTranslation } from 'react-i18next';
import { ColumnSettingsContent } from './column-settings-content';
import { useInDrawer } from '@/components/ui/drawer';
import type { ColumnSettingsResultHook } from '@/hooks/common/column-settings';

interface ColumnSettingsPopoverContentProps {
  columnSettings: ColumnSettingsResultHook;
}

function ColumnSettingsPopoverHeader() {
  const { t } = useTranslation();
  const inDrawer = useInDrawer();

  if (inDrawer) {
    return null;
  }

  return (
    <div className="md:hidden px-4 py-3 border-b border-border-default">
      <span className="text-base font-semibold text-text-primary">
        {t('common.dataTable.columnSettings')}
      </span>
    </div>
  );
}

export function ColumnSettingsPopoverContent(
  props: ColumnSettingsPopoverContentProps
) {
  return (
    <>
      <ColumnSettingsPopoverHeader />
      <ColumnSettingsContent columnSettings={props.columnSettings} />
    </>
  );
}
