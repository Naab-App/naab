import { FloppyDiskIcon } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';

interface StockFormHeaderProps {
  formId: string;
  pageTitle: string;
  submitLabel: string;
  isLoading: boolean;
  hasChanges: boolean;
  BackIcon: Icon;
  onNavigateBack: () => void;
  onSubmit: () => void;
}

export function StockFormHeader(props: StockFormHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b bg-background-base/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-6 py-3">
        <IconButton
          type="button"
          variant="outline"
          size="equal"
          onClick={props.onNavigateBack}
          className="shrink-0"
          icon={<props.BackIcon size={20} weight="regular" />}
          tooltip={false}
        />
        <div className="min-w-0 flex-1">
          <TruncateText
            as="h1"
            className="text-lg font-semibold text-text-primary"
          >
            {props.pageTitle}
          </TruncateText>
        </div>
        <Button
          type="submit"
          form={props.formId}
          variant="primary"
          size="lg"
          loading={props.isLoading}
          disabled={!props.hasChanges}
          onClick={props.onSubmit}
          className="shrink-0 md:min-w-32"
        >
          <FloppyDiskIcon className="size-5 md:hidden" weight="bold" />
          <span className="hidden md:inline">{props.submitLabel}</span>
        </Button>
      </div>
    </header>
  );
}
