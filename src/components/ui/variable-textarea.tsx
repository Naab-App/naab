import * as React from 'react';
import { createPortal } from 'react-dom';
import { CaretRightIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  type DropdownListItem,
  type FollowUpItem,
  type VariableDefinition,
  useVariableTextarea
} from '@/hooks/common/use-variable-textarea';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

const editorVariants = cva(
  'min-h-24 w-full rounded-lg border bg-background-base px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 overflow-y-auto whitespace-pre-wrap wrap-break-word',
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
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
}

interface FloatingListProps {
  items: DropdownListItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onHover: (index: number) => void;
  position: { top: number; left: number };
  header?: React.ReactNode;
  emptyText?: string;
}

function FloatingList(props: FloatingListProps) {
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const headerOffset = props.header ? 1 : 0;
    const el = list.children[props.selectedIndex + headerOffset] as
      | HTMLElement
      | undefined;
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [props.selectedIndex, props.header]);

  return (
    <div
      data-dms-floating-overlay=""
      data-variable-dropdown
      ref={listRef}
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.scrollTop += e.deltaY;
      }}
      className="hide-scrollbar fixed z-[60] min-w-56 max-h-64 overflow-y-auto overscroll-contain rounded-lg border border-border-default bg-background-base p-1.5 shadow-lg"
      style={{
        top: props.position.top,
        left: props.position.left,
        pointerEvents: 'auto'
      }}
    >
      {props.header}
      {props.items.length > 0 ? (
        props.items.map((item, index) => (
          <div
            key={item.id}
            className={cn(
              'flex items-center gap-2.5 rounded-md px-3 py-2 cursor-pointer text-sm transition-colors',
              index === props.selectedIndex
                ? 'bg-secondary text-text-primary'
                : 'text-text-secondary hover:bg-secondary/50'
            )}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              props.onSelect(index);
            }}
            onMouseEnter={() => props.onHover(index)}
          >
            {item.icon && (
              <span className="shrink-0 text-text-tertiary">{item.icon}</span>
            )}
            <TruncateText className="flex-1">{item.label}</TruncateText>
            {item.hasFollowUp && (
              <CaretRightIcon className="ms-auto size-3.5 shrink-0 text-text-tertiary rtl:rotate-180" />
            )}
          </div>
        ))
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
  const resolvedVariant =
    props['aria-invalid'] === true || props['aria-invalid'] === 'true'
      ? 'error'
      : props.variant;

  const resolvedAutoFocus = props.autoFocus && canAutoFocus();

  const vt = useVariableTextarea({
    value: props.value,
    onChange: props.onChange,
    variables: props.variables
  });

  React.useEffect(() => {
    if (resolvedAutoFocus) {
      vt.editorRef.current?.focus();
    }
  }, [resolvedAutoFocus, vt.editorRef]);

  const followUpHeader = React.useMemo(() => {
    if (vt.dropdown.mode !== 'followUp') return undefined;

    return (
      <div className="px-2.5 py-1.5 text-xs font-medium text-text-tertiary border-b border-border-subtle mb-1">
        {t('variableTextarea.selectVisit')}
      </div>
    );
  }, [vt.dropdown.mode, t]);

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
          contentEditable={!props.disabled}
          suppressContentEditableWarning
          role="textbox"
          aria-multiline
          data-slot="variable-textarea"
          className={cn(
            editorVariants({ variant: resolvedVariant }),
            props.disabled && 'cursor-not-allowed opacity-50',
            props.className
          )}
          onInput={vt.handleInput}
          onKeyDown={vt.handleKeyDown}
          onPaste={vt.handlePaste}
          onBlur={vt.handleBlur}
        />
        {vt.isEmpty && props.placeholder && (
          <span className="pointer-events-none absolute inset-0 px-3 py-2 text-sm text-text-tertiary">
            {props.placeholder}
          </span>
        )}
        {vt.dropdown.isOpen &&
          createPortal(
            <FloatingList
              items={vt.dropdownItems}
              selectedIndex={vt.dropdown.selectedIndex}
              onSelect={vt.selectItem}
              onHover={vt.setDropdownSelectedIndex}
              position={vt.dropdown.position}
              header={followUpHeader}
              emptyText={t('variableTextarea.noResults')}
            />,
            document.body
          )}
      </div>
      <div
        data-variable-toolbar
        className="hide-scrollbar flex gap-1.5 overflow-x-auto px-1 pb-0.5"
        onWheel={handleToolbarWheel}
      >
        {props.variables.map((variable) => (
          <button
            key={variable.id}
            type="button"
            className="flex items-center gap-1.5 rounded-md border border-border-default bg-background-base px-3 py-1.5 text-sm font-medium text-text-secondary hover:bg-secondary hover:text-text-primary transition-colors shrink-0"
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
      {vt.toolbarFollowUp.isOpen &&
        createPortal(
          <FloatingList
            items={vt.toolbarFollowUpItems.map((item) => ({
              id: item.id,
              label: item.label
            }))}
            selectedIndex={vt.toolbarFollowUp.selectedIndex}
            onSelect={(index) => {
              const item = vt.toolbarFollowUpItems[index];
              if (item) vt.selectToolbarFollowUpItem(item);
            }}
            onHover={vt.setToolbarFollowUpSelectedIndex}
            position={vt.toolbarFollowUp.anchorRect}
            emptyText={t('variableTextarea.noResults')}
          />,
          document.body
        )}
    </div>
  );
}

export { VariableTextarea };
export type { VariableTextareaProps, VariableDefinition, FollowUpItem };
