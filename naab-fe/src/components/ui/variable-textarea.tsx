import * as React from 'react';
import { createPortal } from 'react-dom';
import { CaretRightIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTranslation } from 'react-i18next';
import {
  FloatingListHighlightItem,
  FloatingListHighlightLayer
} from '@/components/common/floating-list-highlight';
import { TruncateText } from '@/components/common/truncate-text';
import { useFloatingListHighlight } from '@/hooks/common/floating-list-highlight';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import {
  type DropdownListItem,
  type VariableDefinition,
  useVariableTextarea
} from '@/hooks/common/variable-textarea';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

const editorVariants = cva(
  'min-h-24 w-full rounded-lg border bg-background-base px-3 py-2 text-sm leading-[23.6px] text-text-primary outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 overflow-y-auto whitespace-pre-wrap wrap-break-word',
  {
    variants: {
      variant: {
        default:
          'border-border-default hover:border-border-dark focus:border-border-dark',
        error: 'border-error/90 hover:border-error focus:border-error'
      }
    },
    defaultVariants: { variant: 'default' }
  }
);

const ITEM_CLASS =
  'relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-start text-sm transition-colors [&_svg]:text-inherit';

type EditorVariantProps = VariantProps<typeof editorVariants>;

interface VariableTextareaProps extends EditorVariantProps {
  value: string;
  onChange: (value: string) => void;
  variables: VariableDefinition[];
  placeholder?: string;
  previewValue?: string;
  topEndAdornment?: React.ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  'data-invalid'?: boolean | 'true' | 'false';
}

interface FloatingListProps {
  items: DropdownListItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onHover: (index: number) => void;
  position: { top: number; left: number };
  header?: React.ReactNode;
  emptyText?: string;
  motionKey: string;
  resetKey: string;
  navigationSource: 'pointer' | 'keyboard';
}

function clampIndex(index: number, length: number): number {
  return length <= 0 ? 0 : Math.max(0, Math.min(index, length - 1));
}

function rowEmphasis(
  showSlab: boolean,
  navigationSource: 'pointer' | 'keyboard',
  selectedIndex: number,
  index: number,
  pointerHighlighted: boolean
): boolean {
  if (!showSlab) {
    return selectedIndex === index;
  }
  if (navigationSource === 'keyboard') {
    return selectedIndex === index;
  }
  return pointerHighlighted || selectedIndex === index;
}

function rowClassName(showSlab: boolean, emphasized: boolean): string {
  if (showSlab) {
    return cn(
      ITEM_CLASS,
      emphasized ? 'text-secondary-foreground' : 'text-text-secondary'
    );
  }
  return cn(
    ITEM_CLASS,
    emphasized ? 'bg-secondary text-text-primary' : 'text-text-secondary'
  );
}

function stopEvent(event: React.SyntheticEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

function FloatingList(props: FloatingListProps) {
  const showSlab = !useTouchScreen().hasTouchCapability;
  const [listContainerElement, setListContainerElement] =
    React.useState<HTMLElement | null>(null);
  const itemCount = props.items.length;
  const selectedIndex = clampIndex(props.selectedIndex, itemCount);
  const floatingHighlight = useFloatingListHighlight<DropdownListItem>({
    isOpen: itemCount > 0,
    items: props.items,
    getItemKey: (item) => item.id,
    listContainerElement,
    resetKey: props.resetKey,
    initialIndex: selectedIndex
  });

  React.useLayoutEffect(() => {
    if (itemCount === 0) {
      return;
    }
    floatingHighlight.requestHighlightForIndex(
      clampIndex(props.selectedIndex, itemCount),
      { scroll: true, reason: 'keyboard' }
    );
  }, [
    floatingHighlight.requestHighlightForIndex,
    itemCount,
    props.resetKey,
    props.selectedIndex
  ]);

  return (
    <div
      data-dms-floating-overlay=""
      data-variable-dropdown
      className="fixed z-[60] min-w-56 rounded-lg border border-border-default bg-background-base p-1.5 shadow-lg"
      style={{
        top: props.position.top,
        left: props.position.left,
        pointerEvents: 'auto'
      }}
    >
      {props.header}
      {itemCount > 0 ? (
        <div
          ref={setListContainerElement}
          data-variable-dropdown-scroll=""
          onWheel={(event) => {
            stopEvent(event);
            event.currentTarget.scrollTop += event.deltaY;
          }}
          className="hide-scrollbar relative min-h-0 max-h-64 overflow-y-auto overscroll-contain rounded-md"
        >
          <FloatingListHighlightLayer
            motionKey={props.motionKey}
            roundedClassName="rounded-md"
            show={showSlab}
            slab={floatingHighlight.slabHighlight}
          >
            {props.items.map((item, index) => (
              <FloatingListHighlightItem
                key={item.id}
                asChild
                itemKey={item.id}
                onRequestHighlight={() => props.onHover(index)}
              >
                {(ctx) => {
                  const emphasized = rowEmphasis(
                    showSlab,
                    props.navigationSource,
                    selectedIndex,
                    index,
                    ctx.isHighlighted
                  );
                  const accentClass = emphasized
                    ? 'text-inherit'
                    : 'text-text-tertiary';

                  return (
                    <button
                      type="button"
                      className={rowClassName(showSlab, emphasized)}
                      onMouseDown={stopEvent}
                      onClick={(event) => {
                        stopEvent(event);
                        props.onSelect(index);
                      }}
                    >
                      {item.icon ? (
                        <span
                          className={cn('shrink-0 [&_svg]:text-inherit', accentClass)}
                        >
                          {item.icon}
                        </span>
                      ) : null}
                      <TruncateText className="flex-1">
                        {item.label}
                      </TruncateText>
                      {item.hasFollowUp ? (
                        <CaretRightIcon
                          className={cn(
                            'ms-auto size-3.5 shrink-0 rtl:rotate-180',
                            accentClass
                          )}
                        />
                      ) : null}
                    </button>
                  );
                }}
              </FloatingListHighlightItem>
            ))}
          </FloatingListHighlightLayer>
        </div>
      ) : (
        <div className="px-3 py-3 text-center text-sm text-text-tertiary">
          {props.emptyText}
        </div>
      )}
    </div>
  );
}

function VariableTextarea(props: VariableTextareaProps) {
  const { t } = useTranslation();
  const resolvedVariant = isDataInvalid(props) ? 'error' : props.variant;
  const editorClassName = cn(
    editorVariants({ variant: resolvedVariant }),
    props.disabled && 'cursor-not-allowed opacity-50',
    props.className
  );
  const vt = useVariableTextarea({
    value: props.value,
    onChange: props.onChange,
    variables: props.variables
  });

  React.useEffect(() => {
    if (props.autoFocus) {
      focusAutoFocusTarget(vt.editorRef.current);
    }
  }, [props.autoFocus, vt.editorRef]);

  const dropdownResetKey = `${vt.dropdown.mode}:${vt.dropdown.followUpVariableId ?? ''}:${vt.dropdown.query}:${vt.dropdownItems.map((item) => item.id).join('|')}`;
  const toolbarFollowUpResetKey = `${vt.toolbarFollowUp.variableId ?? ''}:${vt.toolbarFollowUpItems.map((item) => item.id).join('|')}`;
  const floatingLists: FloatingListProps[] = [];

  if (vt.dropdown.isOpen) {
    floatingLists.push({
      emptyText:
        vt.dropdown.query.trim() && props.variables.length > 0
          ? t('common.dataTable.criteriaEmptyDescription')
          : t('variableTextarea.noResults'),
      header:
        vt.dropdown.mode === 'followUp' ? (
          <div className="mb-1 border-b border-border-subtle px-2.5 py-1.5 text-xs font-medium text-text-tertiary">
            {t('variableTextarea.selectVisit')}
          </div>
        ) : undefined,
      items: vt.dropdownItems,
      motionKey: 'variable-textarea-at-dropdown',
      navigationSource: vt.dropdownFloatingListNavigationSource,
      onHover: vt.setDropdownSelectedIndex,
      onSelect: vt.selectItem,
      position: vt.dropdown.position,
      resetKey: dropdownResetKey,
      selectedIndex: vt.dropdown.selectedIndex
    });
  }

  if (vt.toolbarFollowUp.isOpen) {
    floatingLists.push({
      emptyText: t('variableTextarea.noResults'),
      items: vt.toolbarFollowUpItems,
      motionKey: 'variable-textarea-toolbar-follow-up',
      navigationSource: vt.toolbarFloatingListNavigationSource,
      onHover: vt.setToolbarFollowUpSelectedIndex,
      onSelect: (index) => {
        const item = vt.toolbarFollowUpItems[index];
        if (item) {
          vt.selectToolbarFollowUpItem(item);
        }
      },
      position: vt.toolbarFollowUp.anchorRect,
      resetKey: toolbarFollowUpResetKey,
      selectedIndex: vt.toolbarFollowUp.selectedIndex
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <div
          ref={vt.editorRef}
          contentEditable={!props.disabled && props.previewValue === undefined}
          suppressContentEditableWarning
          data-slot="variable-textarea"
          className={editorClassName}
          onInput={vt.handleInput}
          onMouseDown={vt.handleMouseDown}
          onKeyDown={vt.handleKeyDown}
          onCopy={vt.handleCopy}
          onCut={vt.handleCut}
          onPaste={vt.handlePaste}
          onBlur={vt.handleBlur}
        />
        {props.previewValue !== undefined ? (
          <div
            data-slot="variable-textarea-preview"
            className={cn(
              editorClassName,
              'pointer-events-none absolute inset-0 z-10'
            )}
          >
            {props.previewValue}
          </div>
        ) : null}
        {props.topEndAdornment ? (
          <div className="absolute top-2 end-2 z-20">
            {props.topEndAdornment}
          </div>
        ) : null}
        {vt.isEmpty && props.placeholder && props.previewValue === undefined ? (
          <span
            className={cn(
              'pointer-events-none absolute inset-0 px-3 py-2 text-sm leading-[23.6px] text-text-tertiary',
              props.topEndAdornment && 'pe-12'
            )}
          >
            {props.placeholder}
          </span>
        ) : null}
        {floatingLists.map((listProps) =>
          createPortal(
            <FloatingList key={listProps.motionKey} {...listProps} />,
            document.body
          )
        )}
      </div>
      <div
        data-variable-toolbar=""
        className="hide-scrollbar flex gap-1.5 overflow-x-auto px-1 pb-0.5"
        onWheel={(event) => {
          const element = event.currentTarget;
          if (element.scrollWidth <= element.clientWidth) {
            return;
          }
          const delta =
            Math.abs(event.deltaX) > Math.abs(event.deltaY)
              ? event.deltaX
              : event.deltaY;
          if (delta === 0) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          element.scrollLeft += delta;
        }}
      >
        {props.variables.map((variable) => (
          <button
            key={variable.id}
            type="button"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border-default bg-background-base px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:bg-secondary hover:text-text-primary"
            onClick={(event) => {
              event.preventDefault();
              vt.insertVariableFromToolbar(variable.id, event.currentTarget);
            }}
          >
            {variable.icon}
            <span>{variable.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export { VariableTextarea };
