import * as React from 'react';

export interface FollowUpItem {
  id: string;
  label: string;
}

export interface VariableDefinition {
  id: string;
  label: string;
  icon?: React.ReactNode;
  hasFollowUp?: boolean;
  followUpItems?: FollowUpItem[];
}

export interface DropdownListItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  hasFollowUp?: boolean;
}

interface DropdownPosition {
  top: number;
  left: number;
}

interface DropdownState {
  isOpen: boolean;
  position: DropdownPosition;
  query: string;
  selectedIndex: number;
  mode: 'variables' | 'followUp';
  followUpVariableId: string | null;
}

interface TriggerInfo {
  query: string;
  triggerNode: Text;
  triggerOffset: number;
  cursorOffset: number;
}

interface ToolbarFollowUpState {
  isOpen: boolean;
  variableId: string | null;
  selectedIndex: number;
  anchorRect: DropdownPosition;
}

interface UseVariableTextareaOptions {
  value: string;
  onChange: (value: string) => void;
  variables: VariableDefinition[];
}

const INITIAL_DROPDOWN: DropdownState = {
  isOpen: false,
  position: { top: 0, left: 0 },
  query: '',
  selectedIndex: 0,
  mode: 'variables',
  followUpVariableId: null
};

const INITIAL_TOOLBAR_FOLLOWUP: ToolbarFollowUpState = {
  isOpen: false,
  variableId: null,
  selectedIndex: 0,
  anchorRect: { top: 0, left: 0 }
};

const CHIP_CLASSES =
  'inline-flex items-center rounded-md border border-border-default bg-background-surface text-text-secondary px-1.5 py-0.5 text-xs font-medium mx-0.5 select-none cursor-default whitespace-nowrap align-middle leading-normal';

function createChipNode(
  variableId: string,
  label: string,
  metadata?: string
): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.contentEditable = 'false';
  chip.className = CHIP_CLASSES;
  chip.dataset.variable = variableId;
  if (metadata) {
    chip.dataset.metadata = metadata;
  }
  chip.textContent = label;

  return chip;
}

function serializeEditorContent(editor: HTMLDivElement): string {
  let result = '';
  let isFirstBlock = true;

  function walk(nodes: NodeListOf<ChildNode>) {
    for (const node of Array.from(nodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        result += (node.textContent ?? '').replace(/\u200B/g, '');
      } else if (node instanceof HTMLBRElement) {
        result += '\n';
      } else if (node instanceof HTMLSpanElement && node.dataset.variable) {
        const vid = node.dataset.variable;
        const meta = node.dataset.metadata;
        result += meta ? `$${vid}:${meta}` : `$${vid}`;
      } else if (node instanceof HTMLDivElement) {
        if (!isFirstBlock && result.length > 0 && !result.endsWith('\n')) {
          result += '\n';
        }
        isFirstBlock = false;
        walk(node.childNodes);
      } else if (node instanceof HTMLElement) {
        walk(node.childNodes);
      }
    }
  }

  walk(editor.childNodes);

  return result;
}

function appendTextSegment(parent: Node, text: string) {
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (i > 0) parent.appendChild(document.createElement('br'));
    if (line) parent.appendChild(document.createTextNode(line));
  });
}

function normalizeVariableSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_\s]+/g, ' ')
    .trim();
}

function buildEditorContent(
  value: string,
  variableMap: Map<string, VariableDefinition>
): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const regex = /\$([a-z_]+)(?::([^\s$]+))?/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(value)) !== null) {
    const textBefore = value.slice(lastIndex, match.index);
    if (textBefore) appendTextSegment(fragment, textBefore);

    const variableId = match[1];
    if (!variableId) {
      fragment.appendChild(document.createTextNode(match[0]));
      lastIndex = regex.lastIndex;
      continue;
    }

    const metadata = match[2];
    const variable = variableMap.get(variableId);

    if (variable) {
      let displayLabel = variable.label;
      if (metadata && variable.followUpItems) {
        const found = variable.followUpItems.find((fi) => fi.id === metadata);
        if (found) displayLabel = found.label;
      }
      fragment.appendChild(createChipNode(variableId, displayLabel, metadata));
    } else {
      fragment.appendChild(document.createTextNode(match[0]));
    }

    lastIndex = regex.lastIndex;
  }

  const remaining = value.slice(lastIndex);
  if (remaining) appendTextSegment(fragment, remaining);

  return fragment;
}

function findDollarTrigger(
  editor: HTMLDivElement,
  options: { allowSingleSpaces?: boolean } = {}
): TriggerInfo | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;

  const range = selection.getRangeAt(0);
  if (!range.collapsed) return null;
  if (!editor.contains(range.startContainer)) return null;

  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return null;

  const text = node.textContent ?? '';
  const offset = range.startOffset;
  const beforeCursor = text.slice(0, offset);
  const dollarIndex = beforeCursor.lastIndexOf('$');

  if (dollarIndex === -1) return null;

  const query = beforeCursor.slice(dollarIndex + 1).replace(/\u200B/g, '');
  if (options.allowSingleSpaces) {
    if (/[\t\n\r]/.test(query) || / {2,}/.test(query)) return null;
  } else if (/\s/.test(query)) {
    return null;
  }

  return {
    query,
    triggerNode: node as Text,
    triggerOffset: dollarIndex,
    cursorOffset: offset
  };
}

function getDropdownPosition(
  editor: HTMLDivElement,
  triggerNode?: Text,
  triggerOffset?: number
): DropdownPosition | null {
  const editorRect = editor.getBoundingClientRect();

  let rect: DOMRect;

  if (triggerNode && triggerOffset !== undefined) {
    const triggerRange = document.createRange();
    try {
      triggerRange.setStart(triggerNode, triggerOffset);
      triggerRange.setEnd(triggerNode, triggerOffset + 1);
      rect = triggerRange.getBoundingClientRect();
    } catch {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return null;
      rect = selection.getRangeAt(0).getBoundingClientRect();
    }
  } else {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.startContainer)) return null;
    rect = range.getBoundingClientRect();
  }

  let top: number;
  let left: number;

  if (rect.height === 0 && rect.width === 0 && rect.top === 0) {
    top = editorRect.bottom + 4;
    left = editorRect.left;
  } else {
    top = rect.bottom + 4;
    left = rect.left;
  }

  const maxHeight = 256;
  if (top + maxHeight > window.innerHeight - 16) {
    const baseTop = rect.top === 0 ? editorRect.top : rect.top;
    top = baseTop - maxHeight - 4;
  }

  const maxWidth = 208;
  if (left + maxWidth > window.innerWidth - 16) {
    left = window.innerWidth - maxWidth - 16;
  }
  if (left < 16) left = 16;

  return { top, left };
}

function clearTriggerText(info: TriggerInfo): void {
  const text = info.triggerNode.textContent ?? '';
  info.triggerNode.textContent =
    text.slice(0, info.triggerOffset) + text.slice(info.cursorOffset);

  const selection = window.getSelection();
  if (!selection) return;

  const newOffset = Math.min(
    info.triggerOffset,
    info.triggerNode.textContent?.length ?? 0
  );
  const range = document.createRange();
  range.setStart(info.triggerNode, newOffset);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

function placeCaretAfter(node: Node): void {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.setStartAfter(node);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

function insertChipAtCaret(
  editor: HTMLDivElement,
  chip: HTMLSpanElement
): void {
  const selection = window.getSelection();

  if (
    !selection ||
    selection.rangeCount === 0 ||
    !editor.contains(selection.anchorNode)
  ) {
    const anchor = document.createTextNode('\u200B');
    editor.appendChild(chip);
    editor.appendChild(anchor);
    placeCaretAfter(anchor);

    return;
  }

  const range = selection.getRangeAt(0);
  if (!range.collapsed) range.deleteContents();

  const frag = document.createDocumentFragment();
  frag.appendChild(chip);
  const anchor = document.createTextNode('\u200B');
  frag.appendChild(anchor);

  range.insertNode(frag);
  placeCaretAfter(anchor);
}

export function useVariableTextarea(options: UseVariableTextareaOptions) {
  const editorRef = React.useRef<HTMLDivElement>(null);
  const lastValueRef = React.useRef(options.value);
  const skipNextInputRef = React.useRef(false);
  const triggerInfoRef = React.useRef<TriggerInfo | null>(null);
  const pendingFollowUpVarRef = React.useRef<string | null>(null);
  const onChange = options.onChange;

  const [dropdown, setDropdown] =
    React.useState<DropdownState>(INITIAL_DROPDOWN);
  const [toolbarFollowUp, setToolbarFollowUp] =
    React.useState<ToolbarFollowUpState>(INITIAL_TOOLBAR_FOLLOWUP);

  const variableMap = React.useMemo(
    () => new Map(options.variables.map((v) => [v.id, v])),
    [options.variables]
  );

  const dropdownItems: DropdownListItem[] = React.useMemo(() => {
    if (dropdown.mode === 'followUp') {
      const variable = variableMap.get(dropdown.followUpVariableId ?? '');

      return (variable?.followUpItems ?? []).map((item) => ({
        id: item.id,
        label: item.label,
        hasFollowUp: false
      }));
    }
    const normalizedQuery = normalizeVariableSearchText(dropdown.query);

    return options.variables
      .filter(
        (v) =>
          normalizeVariableSearchText(v.id).includes(normalizedQuery) ||
          normalizeVariableSearchText(v.label).includes(normalizedQuery)
      )
      .map((v) => ({
        id: v.id,
        label: v.label,
        icon: v.icon,
        hasFollowUp: v.hasFollowUp ?? false
      }));
  }, [
    dropdown.mode,
    dropdown.followUpVariableId,
    dropdown.query,
    options.variables,
    variableMap
  ]);

  const toolbarFollowUpItems: FollowUpItem[] = React.useMemo(() => {
    if (!toolbarFollowUp.variableId) return [];
    const variable = variableMap.get(toolbarFollowUp.variableId);

    return variable?.followUpItems ?? [];
  }, [toolbarFollowUp.variableId, variableMap]);

  const isEmpty = !options.value || options.value.trim() === '';

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (editor.childNodes.length === 0 && options.value) {
      editor.appendChild(buildEditorContent(options.value, variableMap));
      lastValueRef.current = options.value;
    }
  }, [options.value, variableMap]);

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (options.value === lastValueRef.current) return;

    const currentSerialized = serializeEditorContent(editor);
    if (options.value === currentSerialized) {
      lastValueRef.current = options.value;

      return;
    }

    editor.innerHTML = '';
    if (options.value) {
      editor.appendChild(buildEditorContent(options.value, variableMap));
    }
    lastValueRef.current = options.value;
  }, [options.value, variableMap]);

  const syncAndNotify = React.useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const serialized = serializeEditorContent(editor);
    lastValueRef.current = serialized;
    onChange(serialized);
  }, [onChange]);

  const closeDropdown = React.useCallback(() => {
    setDropdown(INITIAL_DROPDOWN);
    triggerInfoRef.current = null;
    pendingFollowUpVarRef.current = null;
  }, []);

  const closeToolbarFollowUp = React.useCallback(() => {
    setToolbarFollowUp(INITIAL_TOOLBAR_FOLLOWUP);
  }, []);

  const selectItem = React.useCallback(
    (index: number) => {
      const item = dropdownItems[index];
      if (!item) return;

      const editor = editorRef.current;
      if (!editor) return;

      if (dropdown.mode === 'followUp') {
        const variableId = dropdown.followUpVariableId;
        if (!variableId) return;
        insertChipAtCaret(
          editor,
          createChipNode(variableId, item.label, item.id)
        );
        closeDropdown();
        syncAndNotify();

        return;
      }

      const variable = variableMap.get(item.id);
      if (!variable) return;

      const trigger = triggerInfoRef.current;
      if (trigger) {
        skipNextInputRef.current = true;
        clearTriggerText(trigger);
        triggerInfoRef.current = null;
      }

      if (variable.hasFollowUp && variable.followUpItems?.length) {
        pendingFollowUpVarRef.current = variable.id;
        setDropdown((prev) => ({
          ...prev,
          mode: 'followUp',
          followUpVariableId: variable.id,
          selectedIndex: 0,
          query: ''
        }));
        syncAndNotify();
      } else {
        insertChipAtCaret(editor, createChipNode(variable.id, variable.label));
        closeDropdown();
        syncAndNotify();
      }
    },
    [
      dropdownItems,
      dropdown.mode,
      dropdown.followUpVariableId,
      variableMap,
      closeDropdown,
      syncAndNotify
    ]
  );

  const selectToolbarFollowUpItem = React.useCallback(
    (item: FollowUpItem) => {
      const editor = editorRef.current;
      if (!editor) return;

      const variableId = toolbarFollowUp.variableId;
      if (!variableId) return;

      editor.focus();
      insertChipAtCaret(
        editor,
        createChipNode(variableId, item.label, item.id)
      );
      closeToolbarFollowUp();
      syncAndNotify();
    },
    [toolbarFollowUp.variableId, closeToolbarFollowUp, syncAndNotify]
  );

  const handleInput = React.useCallback(() => {
    if (skipNextInputRef.current) {
      skipNextInputRef.current = false;
      syncAndNotify();

      return;
    }

    syncAndNotify();

    const editor = editorRef.current;
    if (!editor) return;

    if (dropdown.mode === 'followUp') return;

    const trigger = findDollarTrigger(editor, {
      allowSingleSpaces: dropdown.isOpen
    });
    if (trigger) {
      triggerInfoRef.current = trigger;
      const position = getDropdownPosition(
        editor,
        trigger.triggerNode,
        trigger.triggerOffset
      );
      if (position) {
        setDropdown({
          isOpen: true,
          position,
          query: trigger.query,
          selectedIndex: 0,
          mode: 'variables',
          followUpVariableId: null
        });
      }
    } else {
      closeDropdown();
    }
  }, [syncAndNotify, dropdown.mode, dropdown.isOpen, closeDropdown]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (toolbarFollowUp.isOpen) {
        const items = toolbarFollowUpItems;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          setToolbarFollowUp((prev) => ({
            ...prev,
            selectedIndex: Math.min(prev.selectedIndex + 1, items.length - 1)
          }));

          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopPropagation();
          setToolbarFollowUp((prev) => ({
            ...prev,
            selectedIndex: Math.max(prev.selectedIndex - 1, 0)
          }));

          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          const item = items[toolbarFollowUp.selectedIndex];
          if (item) selectToolbarFollowUpItem(item);

          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeToolbarFollowUp();

          return;
        }
      }

      if (dropdown.isOpen) {
        const count = dropdownItems.length;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          setDropdown((prev) => ({
            ...prev,
            selectedIndex: Math.min(
              prev.selectedIndex + 1,
              Math.max(count - 1, 0)
            )
          }));

          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopPropagation();
          setDropdown((prev) => ({
            ...prev,
            selectedIndex: Math.max(prev.selectedIndex - 1, 0)
          }));

          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          e.stopPropagation();
          selectItem(dropdown.selectedIndex);

          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeDropdown();

          return;
        }
      }

      if (e.key === 'Enter') {
        e.stopPropagation();
      }
    },
    [
      dropdown,
      dropdownItems,
      selectItem,
      closeDropdown,
      toolbarFollowUp,
      toolbarFollowUpItems,
      selectToolbarFollowUpItem,
      closeToolbarFollowUp
    ]
  );

  const handlePaste = React.useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      e.preventDefault();
      const text = e.clipboardData.getData('text/plain');
      document.execCommand('insertText', false, text);
    },
    []
  );

  const handleBlur = React.useCallback(
    (e: React.FocusEvent<HTMLDivElement>) => {
      const related = e.relatedTarget as HTMLElement | null;
      if (
        related?.closest('[data-variable-dropdown]') ||
        related?.closest('[data-variable-toolbar]')
      ) {
        return;
      }

      setTimeout(() => {
        if (dropdown.mode !== 'followUp') {
          closeDropdown();
        }
        closeToolbarFollowUp();
      }, 150);
    },
    [dropdown.mode, closeDropdown, closeToolbarFollowUp]
  );

  const insertVariableFromToolbar = React.useCallback(
    (variableId: string, anchorEl: HTMLElement) => {
      const variable = variableMap.get(variableId);
      if (!variable) return;

      const editor = editorRef.current;
      if (!editor) return;

      editor.focus();

      if (variable.hasFollowUp && variable.followUpItems?.length) {
        const rect = anchorEl.getBoundingClientRect();
        setToolbarFollowUp({
          isOpen: true,
          variableId,
          selectedIndex: 0,
          anchorRect: { top: rect.bottom + 4, left: rect.left }
        });
      } else {
        insertChipAtCaret(editor, createChipNode(variable.id, variable.label));
        syncAndNotify();
      }
    },
    [variableMap, syncAndNotify]
  );

  const setDropdownSelectedIndex = React.useCallback((index: number) => {
    setDropdown((prev) => ({ ...prev, selectedIndex: index }));
  }, []);

  const setToolbarFollowUpSelectedIndex = React.useCallback((index: number) => {
    setToolbarFollowUp((prev) => ({ ...prev, selectedIndex: index }));
  }, []);

  return {
    editorRef,
    isEmpty,
    dropdown,
    dropdownItems,
    toolbarFollowUp,
    toolbarFollowUpItems,
    handleInput,
    handleKeyDown,
    handlePaste,
    handleBlur,
    selectItem,
    selectToolbarFollowUpItem,
    insertVariableFromToolbar,
    closeDropdown,
    closeToolbarFollowUp,
    setDropdownSelectedIndex,
    setToolbarFollowUpSelectedIndex
  };
}
