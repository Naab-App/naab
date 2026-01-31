import { useTranslation } from 'react-i18next';

interface LegendItemProps {
  color: string;
  tLabel: string;
}

export function LegendItem(props: LegendItemProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-x-1.5">
      <div
        className="size-2.5 rounded-sm"
        style={{ backgroundColor: props.color }}
      />
      <span className="text-text-secondary text-xs">{t(props.tLabel as never)}</span>
    </div>
  );
}
