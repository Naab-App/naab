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
  type FollowUpItem,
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
    defaultVariants: {
      variant: 'default'
    }
  }
);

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

function clampListIndex(selectedIndex: number, length: number): number {
  if (length <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(selectedIndex, length - 1));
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
  onListElement?: (element: HTMLElement | null) => void;
  navigationSource: 'pointer' | 'keyboard';
}

function FloatingList(props: FloatingListProps) {
  const touchScreen = useTouchScreen();
  const showSlabLayer = !touchScreen.hasTouchCapability;
  const [listContainerElement, setListContainerElement] =
    React.useState<HTMLElement | null>(null);

  const mergedScrollRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      setListContainerElement(node);
      props.onListElement?.(node);
    },
    [props.onListElement]
  );

  const getItemKey = React.useCallback((item: DropdownListItem) => item.id, []);

  const itemCount = props.items.length;
  const clampedIndex = clampListIndex(props.selectedIndex, itemCount);

  const floatingHighlight = useFloatingListHighlight<DropdownListItem>({
    isOpen: itemCount > 0,
    items: props.items,
    getItemKey,
    listContainerElement,
    resetKey: props.resetKey,
    initialIndex: clampedIndex
  });

  React.useLayoutEffect(() => {
    if (itemCount === 0) {
      return;
    }

    const ix = clampListIndex(props.selectedIndex, itemCount);
    floatingHighlight.requestHighlightForIndex(ix, {
      scroll: true,
      reason: 'keyboard'
    });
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
      {props.items.length > 0 ? (
        <div
          ref={mergedScrollRef}
          data-variable-dropdown-scroll=""
          onWheel={(event) => {
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.scrollTop += event.deltaY;
          }}
          className="hide-scrollbar relative min-h-0 max-h-64 overflow-y-auto overscroll-contain rounded-md"
        >
          <FloatingListHighlightLayer
            motionKey={props.motionKey}
            roundedClassName="rounded-md"
            show={showSlabLayer}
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
                  const isEmphasizedRow = showSlabLayer
                    ? props.navigationSource === 'keyboard'
                      ? clampedIndex === index
                      : ctx.isHighlighted || clampedIndex === index
                    : clampedIndex === index;
                  const iconMuted = !isEmphasizedRow;

                  return (
                    <button
                      type="button"
                      className={cn(
                        'relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-start text-sm transition-colors [&_svg]:text-inherit',
                        showSlabLayer &&
                          isEmphasizedRow &&
                          'text-secondary-foreground',
                        showSlabLayer &&
                          !isEmphasizedRow &&
                          'text-text-secondary',
                        !showSlabLayer &&
                          clampedIndex === index &&
                          'bg-secondary text-text-primary',
                        !showSlabLayer &&
                          clampedIndex !== index &&
                          'text-text-secondary'
                      )}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                      }}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        props.onSelect(index);
                      }}
                    >
                      {item.icon ? (
                        <span
                          className={cn(
                            'shrink-0 [&_svg]:text-inherit',
                            iconMuted ? 'text-text-tertiary' : 'text-inherit'
                          )}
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
                            iconMuted ? 'text-text-tertiary' : 'text-inherit'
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

  const followUpHeader = React.useMemo(() => {
    if (vt.dropdown.mode !== 'followUp') {
      return undefined;
    }

    return (
      <div className="mb-1 border-b border-border-subtle px-2.5 py-1.5 text-xs font-medium text-text-tertiary">
        {t('variableTextarea.selectVisit')}
      </div>
    );
  }, [vt.dropdown.mode, t]);

  const dropdownResetKey = React.useMemo(
    () =>
      `${vt.dropdown.mode}:${vt.dropdown.followUpVariableId ?? ''}:${vt.dropdown.query}:${vt.dropdownItems.map((i) => i.id).join('|')}`,
    [
      vt.dropdown.mode,
      vt.dropdown.followUpVariableId,
      vt.dropdown.query,
      vt.dropdownItems
    ]
  );

  const toolbarFollowUpResetKey = React.useMemo(
    () =>
      `${vt.toolbarFollowUp.variableId ?? ''}:${vt.toolbarFollowUpItems.map((i) => i.id).join('|')}`,
    [vt.toolbarFollowUp.variableId, vt.toolbarFollowUpItems]
  );

  const handleToolbarWheel = React.useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const element = e.currentTarget;
      if (element.scrollWidth <= element.clientWidth) {
        return;
      }
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      element.scrollLeft += delta;
    },
    []
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <div
          ref={vt.editorRef}
          contentEditable={!props.disabled && props.previewValue === undefined}
          suppressContentEditableWarning
          role="textbox"
          data-slot="variable-textarea"
          className={cn(
            editorVariants({ variant: resolvedVariant }),
            props.disabled && 'cursor-not-allowed opacity-50',
            props.className
          )}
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
              editorVariants({ variant: resolvedVariant }),
              props.className,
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
        {vt.dropdown.isOpen
          ? createPortal(
              <FloatingList
                emptyText={
                  vt.dropdown.query.trim() && props.variables.length > 0
                    ? t('common.dataTable.criteriaEmptyDescription')
                    : t('variableTextarea.noResults')
                }
                header={followUpHeader}
                items={vt.dropdownItems}
                motionKey="variable-textarea-at-dropdown"
                navigationSource={vt.dropdownFloatingListNavigationSource}
                onHover={vt.setDropdownSelectedIndex}
                onSelect={vt.selectItem}
                position={vt.dropdown.position}
                resetKey={dropdownResetKey}
                selectedIndex={vt.dropdown.selectedIndex}
              />,
              document.body
            )
          : null}
      </div>
      <div
        data-variable-toolbar=""
        className="hide-scrollbar flex gap-1.5 overflow-x-auto px-1 pb-0.5"
        onWheel={handleToolbarWheel}
      >
        {props.variables.map((variable) => (
          <button
            key={variable.id}
            type="button"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-border-default bg-background-base px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:bg-secondary hover:text-text-primary"
            onClick={(e) => {
              e.preventDefault();
              vt.insertVariableFromToolbar(variable.id, e.currentTarget);
            }}
          >
            {variable.icon}
            <span>{variable.label}</span>
          </button>
        ))}
      </div>
      {vt.toolbarFollowUp.isOpen
        ? createPortal(
            <FloatingList
              emptyText={t('variableTextarea.noResults')}
              items={vt.toolbarFollowUpItems.map((item) => ({
                id: item.id,
                label: item.label
              }))}
              motionKey="variable-textarea-toolbar-follow-up"
              navigationSource={vt.toolbarFloatingListNavigationSource}
              onHover={vt.setToolbarFollowUpSelectedIndex}
              onSelect={(index) => {
                const item = vt.toolbarFollowUpItems[index];
                if (item) {
                  vt.selectToolbarFollowUpItem(item);
                }
              }}
              position={vt.toolbarFollowUp.anchorRect}
              resetKey={toolbarFollowUpResetKey}
              selectedIndex={vt.toolbarFollowUp.selectedIndex}
            />,
            document.body
          )
        : null}
    </div>
  );
}

export { VariableTextarea };
export type { VariableTextareaProps, VariableDefinition, FollowUpItem };
