import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import type { AllPatientsTableHook } from '@/hooks/pages/_app/dashboard/all-patients-table';

interface AllPatientsTableFooterProps {
  allPatientsTable: AllPatientsTableHook;
}

const PAGINATION_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-x-1.5 @max-[520px]:gap-x-0 @max-[520px]:px-2';

export function AllPatientsTableFooter(props: AllPatientsTableFooterProps) {
  const PreviousIcon = props.allPatientsTable.tableFooter.isRtl
    ? CaretRightIcon
    : CaretLeftIcon;
  const NextIcon = props.allPatientsTable.tableFooter.isRtl
    ? CaretLeftIcon
    : CaretRightIcon;

  return (
    <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2 md:gap-3 border-t border-border-default pt-3 md:pt-4 text-sm text-text-secondary">
      <TruncateText
        as="span"
        className="min-w-0 flex-1 text-start tabular-nums text-text-tertiary"
      >
        {props.allPatientsTable.tableFooter.showingEntriesLabel}
      </TruncateText>
      <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
        <Button
          variant="outline"
          size="xs"
          className={PAGINATION_BUTTON_CLASS}
          disabled={props.allPatientsTable.tableFooter.isPreviousDisabled}
          onClick={props.allPatientsTable.dataTable.goToPreviousPage}
        >
          <PreviousIcon
            className="size-4 shrink-0 @min-[521px]:-ms-1"
            weight="regular"
          />
          <span className="inline @max-[520px]:hidden">
            {props.allPatientsTable.tableFooter.previousLabel}
          </span>
        </Button>
        <Button
          variant="outline"
          size="xs"
          className={PAGINATION_BUTTON_CLASS}
          disabled={props.allPatientsTable.tableFooter.isNextDisabled}
          onClick={props.allPatientsTable.dataTable.goToNextPage}
        >
          <span className="inline @max-[520px]:hidden">
            {props.allPatientsTable.tableFooter.nextLabel}
          </span>
          <NextIcon
            className="size-4 shrink-0 @min-[521px]:-me-1"
            weight="regular"
          />
        </Button>
      </div>
    </div>
  );
}
