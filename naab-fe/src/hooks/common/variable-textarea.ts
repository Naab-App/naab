import * as React from 'react';

interface FollowUpItem {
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

interface VariableTextareaPropsHook {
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

const VARIABLE_CHIP_SELECTOR = 'span[data-variable]';
const VARIABLE_TRIGGER_CHAR = '@';

export const VARIABLE_TOKEN_PARSE_PATTERN =
  /(?:@|\$)([a-z_]+)(?::([^\s@$]+))?/g;

const CHIP_CLASSES =
  'inline-flex items-center rounded-md border border-border-default bg-background-surface text-text-secondary px-1.5 py-0.5 text-xs font-medium mx-0.5 cursor-default whitespace-nowrap align-middle leading-normal data-[selected=true]:border-primary';

const FLOATING_VARIABLE_LIST_MIN_WIDTH_PX = 224;
const FLOATING_PANEL_VIEWPORT_PADDING = 16;

function createChipNode(
  variableId: string,
  label: string,
  metadata?: string
): HTMLSpanElement {
  const chip = document.createElement('span');
  chip.contentEditable = 'false';
  chip.className = CHIP_CLASSES;
  chip.dataset.variable = variableId;
  if (metadata) chip.dataset.metadata = metadata;
  chip.textContent = label;

  return chip;
}

function serializeNodes(nodes: NodeListOf<ChildNode>): string {
  let result = '';
  let isFirstBlock = true;

  const walk = (childNodes: NodeListOf<ChildNode>) => {
    for (const node of childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        result += (node.textContent ?? '').replace(/\u200B/g, '');
      } else if (node instanceof HTMLBRElement) {
        result += '\n';
      } else if (node instanceof HTMLSpanElement && node.dataset.variable) {
        const vid = node.dataset.variable;
        const meta = node.dataset.metadata;
        result += meta ? `@${vid}:${meta}` : `@${vid}`;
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
  };

  walk(nodes);

  return result;
}

function serializeEditorContent(editor: HTMLDivElement): string {
  return serializeNodes(editor.childNodes);
}

function appendTextSegment(parent: Node, text: string) {
  text.split('\n').forEach((line, i) => {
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
  const regex = new RegExp(
    VARIABLE_TOKEN_PARSE_PATTERN.source,
    VARIABLE_TOKEN_PARSE_PATTERN.flags
  );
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
      const followUp = metadata
        ? variable.followUpItems?.find((fi) => fi.id === metadata)
        : undefined;
      fragment.appendChild(
        createChipNode(variableId, followUp?.label ?? variable.label, metadata)
      );
    } else {
      fragment.appendChild(document.createTextNode(match[0]));
    }

    lastIndex = regex.lastIndex;
  }

  const remaining = value.slice(lastIndex);
  if (remaining) appendTextSegment(fragment, remaining);

  return fragment;
}

function findVariableTrigger(
  editor: HTMLDivElement,
  options: { allowSingleSpaces?: boolean } = {}
): TriggerInfo | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !selection.getRangeAt(0).collapsed) return null;

  const range = selection.getRangeAt(0);
  if (!editor.contains(range.startContainer)) return null;

  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return null;

  const text = node.textContent ?? '';
  const offset = range.startOffset;
  const beforeCursor = text.slice(0, offset);
  const triggerIndex = beforeCursor.lastIndexOf(VARIABLE_TRIGGER_CHAR);
  if (triggerIndex === -1) return null;

  const charBefore = triggerIndex === 0 ? null : text[triggerIndex - 1];
  if (charBefore !== null && !/\s/u.test(charBefore)) return null;

  const query = beforeCursor.slice(triggerIndex + 1).replace(/\u200B/g, '');
  const queryInvalid = options.allowSingleSpaces
    ? /[\t\n\r]/.test(query) || / {2,}/.test(query)
    : /\s/.test(query);
  if (queryInvalid) return null;

  return {
    query,
    triggerNode: node as Text,
    triggerOffset: triggerIndex,
    cursorOffset: offset
  };
}

function getResolvedTextDirection(
  anchorElement?: HTMLElement | null
): 'ltr' | 'rtl' {
  if (typeof document === 'undefined') return 'ltr';

  let el: HTMLElement | null | undefined = anchorElement;
  while (el) {
    const dir = el.getAttribute('dir');
    if (dir === 'rtl' || dir === 'ltr') return dir;
    el = el.parentElement ?? undefined;
  }

  const computed = anchorElement
    ? getComputedStyle(anchorElement).direction
    : '';
  if (computed === 'rtl' || computed === 'ltr') return computed;

  return (document.documentElement.dir || document.body?.dir) === 'rtl'
    ? 'rtl'
    : 'ltr';
}

function getFloatingDropdownLeftPx(
  referenceRect: DOMRect,
  direction: 'ltr' | 'rtl'
): number {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const estimatedWidth = FLOATING_VARIABLE_LIST_MIN_WIDTH_PX;
  const pad = FLOATING_PANEL_VIEWPORT_PADDING;
  const raw =
    direction === 'rtl'
      ? referenceRect.right - estimatedWidth
      : referenceRect.left;

  return Math.max(pad, Math.min(raw, vw - estimatedWidth - pad));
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
      if (!selection?.rangeCount) return null;
      rect = selection.getRangeAt(0).getBoundingClientRect();
    }
  } else {
    const selection = window.getSelection();
    if (!selection?.rangeCount) return null;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.startContainer)) return null;
    rect = range.getBoundingClientRect();
  }

  const emptyRect = rect.height === 0 && rect.width === 0 && rect.top === 0;
  const horizontalRect = emptyRect ? editorRect : rect;
  let top = horizontalRect.bottom + 4;
  const maxHeight = 256;

  if (top + maxHeight > window.innerHeight - 16) {
    const baseTop = rect.top === 0 ? editorRect.top : rect.top;
    top = baseTop - maxHeight - 4;
  }

  return {
    top,
    left: getFloatingDropdownLeftPx(
      horizontalRect,
      getResolvedTextDirection(editor)
    )
  };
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

function getEditorCaretRange(editor: HTMLDivElement): Range | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !editor.contains(selection.anchorNode)) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (!range.collapsed) range.deleteContents();

  return range;
}

function insertChipAtCaret(
  editor: HTMLDivElement,
  chip: HTMLSpanElement
): void {
  const range = getEditorCaretRange(editor);
  if (!range) {
    editor.appendChild(chip);
    placeCaretAfter(chip);

    return;
  }

  range.insertNode(chip);
  placeCaretAfter(chip);
}

function insertFragmentAtCaret(
  editor: HTMLDivElement,
  fragment: DocumentFragment
): void {
  const insertedNodes = Array.from(fragment.childNodes);
  if (insertedNodes.length === 0) return;

  const lastInserted = insertedNodes[insertedNodes.length - 1];
  const range = getEditorCaretRange(editor);

  if (!range) {
    insertedNodes.forEach((node) => editor.appendChild(node));
    placeCaretAfter(lastInserted);

    return;
  }

  range.insertNode(fragment);
  placeCaretAfter(lastInserted);
}

function doesRangeIntersectNode(range: Range, node: Node): boolean {
  try {
    return range.intersectsNode(node);
  } catch {
    return false;
  }
}

function getSelectedVariableChipsRange(editor: HTMLDivElement): Range | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;

  const range = selection.getRangeAt(0);
  if (range.collapsed || !doesRangeIntersectNode(range, editor)) return null;

  return range;
}

function syncSelectedVariableChips(editor: HTMLDivElement): void {
  const range = getSelectedVariableChipsRange(editor);
  editor
    .querySelectorAll<HTMLSpanElement>(VARIABLE_CHIP_SELECTOR)
    .forEach((chip) => {
      if (range && doesRangeIntersectNode(range, chip)) {
        chip.dataset.selected = 'true';
      } else {
        delete chip.dataset.selected;
      }
    });
}

function getEventVariableChip(
  editor: HTMLDivElement,
  target: EventTarget | null
): HTMLSpanElement | null {
  if (!(target instanceof HTMLElement)) return null;
  const chip = target.closest<HTMLSpanElement>(VARIABLE_CHIP_SELECTOR);

  return chip && editor.contains(chip) ? chip : null;
}

function selectVariableChip(
  editor: HTMLDivElement,
  chip: HTMLSpanElement
): void {
  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  range.selectNode(chip);
  selection.removeAllRanges();
  selection.addRange(range);
  syncSelectedVariableChips(editor);
}

function getSerializedSelection(editor: HTMLDivElement): string {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return '';

  const range = selection.getRangeAt(0);
  if (range.collapsed || !doesRangeIntersectNode(range, editor)) return '';

  return serializeNodes(range.cloneContents().childNodes);
}

function useClampSelectedIndex<TState extends { selectedIndex: number }>(
  isOpen: boolean,
  length: number,
  setState: React.Dispatch<React.SetStateAction<TState>>
) {
  React.useLayoutEffect(() => {
    if (!isOpen || length === 0) return;
    setState((prev) => {
      const nextIndex = Math.min(prev.selectedIndex, length - 1);

      return nextIndex === prev.selectedIndex
        ? prev
        : { ...prev, selectedIndex: nextIndex };
    });
  }, [isOpen, length, setState]);
}

function blockListKeyboardEvent(
  event: React.KeyboardEvent<HTMLDivElement>,
  onKeyboardNav: () => void
) {
  event.preventDefault();
  event.stopPropagation();
  onKeyboardNav();
}

function handleOpenListKeyboard(
  event: React.KeyboardEvent<HTMLDivElement>,
  options: {
    itemCount: number;
    selectedIndex: number;
    setSelectedIndex: (next: number) => void;
    onConfirm: () => void;
    onDismiss: () => void;
    onKeyboardNav: () => void;
    confirmKeys?: ReadonlyArray<'Enter' | 'Tab'>;
  }
): boolean {
  const confirmKeys = options.confirmKeys ?? ['Enter'];
  const {
    itemCount,
    selectedIndex,
    setSelectedIndex,
    onConfirm,
    onDismiss,
    onKeyboardNav
  } = options;

  if (event.key === 'ArrowDown') {
    blockListKeyboardEvent(event, onKeyboardNav);
    setSelectedIndex(Math.min(selectedIndex + 1, Math.max(itemCount - 1, 0)));

    return true;
  }
  if (event.key === 'ArrowUp') {
    blockListKeyboardEvent(event, onKeyboardNav);
    setSelectedIndex(Math.max(selectedIndex - 1, 0));

    return true;
  }
  if (confirmKeys.includes(event.key as 'Enter' | 'Tab')) {
    blockListKeyboardEvent(event, onKeyboardNav);
    onConfirm();

    return true;
  }
  if (event.key === 'Escape') {
    blockListKeyboardEvent(event, onKeyboardNav);
    onDismiss();

    return true;
  }

  return false;
}

export function useVariableTextarea(props: VariableTextareaPropsHook) {
  const editorRef = React.useRef<HTMLDivElement>(null);
  const lastValueRef = React.useRef(props.value);
  const triggerInfoRef = React.useRef<TriggerInfo | null>(null);
  const pendingFollowUpVarRef = React.useRef<string | null>(null);
  const onChange = props.onChange;

  const [dropdown, setDropdown] =
    React.useState<DropdownState>(INITIAL_DROPDOWN);
  const [toolbarFollowUp, setToolbarFollowUp] =
    React.useState<ToolbarFollowUpState>(INITIAL_TOOLBAR_FOLLOWUP);
  const [
    dropdownFloatingListNavigationSource,
    setDropdownFloatingListNavigationSource
  ] = React.useState<'pointer' | 'keyboard'>('pointer');
  const [
    toolbarFloatingListNavigationSource,
    setToolbarFloatingListNavigationSource
  ] = React.useState<'pointer' | 'keyboard'>('pointer');

  const variableMap = React.useMemo(
    () => new Map(props.variables.map((v) => [v.id, v])),
    [props.variables]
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

    return props.variables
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
    props.variables,
    variableMap
  ]);

  const toolbarFollowUpItems: FollowUpItem[] = React.useMemo(() => {
    if (!toolbarFollowUp.variableId) return [];

    return variableMap.get(toolbarFollowUp.variableId)?.followUpItems ?? [];
  }, [toolbarFollowUp.variableId, variableMap]);

  useClampSelectedIndex(dropdown.isOpen, dropdownItems.length, setDropdown);
  useClampSelectedIndex(
    toolbarFollowUp.isOpen,
    toolbarFollowUpItems.length,
    setToolbarFollowUp
  );

  const isEmpty = !props.value || props.value.trim() === '';

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (editor.childNodes.length === 0 && props.value) {
      editor.appendChild(buildEditorContent(props.value, variableMap));
      lastValueRef.current = props.value;
    }
  }, [props.value, variableMap]);

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (props.value === lastValueRef.current) return;

    const currentSerialized = serializeEditorContent(editor);
    if (props.value === currentSerialized) {
      lastValueRef.current = props.value;

      return;
    }

    editor.innerHTML = '';
    if (props.value) {
      editor.appendChild(buildEditorContent(props.value, variableMap));
    }
    lastValueRef.current = props.value;
  }, [props.value, variableMap]);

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
        clearTriggerText(trigger);
        triggerInfoRef.current = null;
      }

      if (variable.hasFollowUp && variable.followUpItems?.length) {
        pendingFollowUpVarRef.current = variable.id;
        setDropdownFloatingListNavigationSource('pointer');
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
    syncAndNotify();

    const editor = editorRef.current;
    if (!editor) return;
    if (dropdown.mode === 'followUp') return;

    const trigger = findVariableTrigger(editor, {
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
        setDropdownFloatingListNavigationSource('pointer');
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

  const handleMouseDown = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      const chip = getEventVariableChip(editor, e.target);
      if (!chip) return;

      e.preventDefault();
      editor.focus();
      selectVariableChip(editor, chip);
      closeDropdown();
      closeToolbarFollowUp();
    },
    [closeDropdown, closeToolbarFollowUp]
  );

  React.useEffect(() => {
    const handleSelectionChange = () => {
      const editor = editorRef.current;
      if (!editor) return;
      syncSelectedVariableChips(editor);
    };

    document.addEventListener('selectionchange', handleSelectionChange);

    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, []);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (toolbarFollowUp.isOpen) {
        const handled = handleOpenListKeyboard(e, {
          itemCount: toolbarFollowUpItems.length,
          selectedIndex: toolbarFollowUp.selectedIndex,
          setSelectedIndex: (next) =>
            setToolbarFollowUp((prev) => ({ ...prev, selectedIndex: next })),
          onConfirm: () => {
            const item = toolbarFollowUpItems[toolbarFollowUp.selectedIndex];
            if (item) selectToolbarFollowUpItem(item);
          },
          onDismiss: closeToolbarFollowUp,
          onKeyboardNav: () =>
            setToolbarFloatingListNavigationSource('keyboard')
        });
        if (handled) return;
      }

      if (dropdown.isOpen) {
        const handled = handleOpenListKeyboard(e, {
          itemCount: dropdownItems.length,
          selectedIndex: dropdown.selectedIndex,
          setSelectedIndex: (next) =>
            setDropdown((prev) => ({ ...prev, selectedIndex: next })),
          onConfirm: () => selectItem(dropdown.selectedIndex),
          onDismiss: closeDropdown,
          onKeyboardNav: () =>
            setDropdownFloatingListNavigationSource('keyboard'),
          confirmKeys: ['Enter', 'Tab']
        });
        if (handled) return;
      }

      if (e.key === 'Enter') e.stopPropagation();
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

  const handleCopy = React.useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      const serialized = getSerializedSelection(editor);
      if (!serialized) return;

      e.preventDefault();
      e.clipboardData.setData('text/plain', serialized);
    },
    []
  );

  const handleCut = React.useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      const serialized = getSerializedSelection(editor);
      if (!serialized) return;

      e.preventDefault();
      e.clipboardData.setData('text/plain', serialized);

      const selection = window.getSelection();
      if (!selection?.rangeCount) return;

      selection.getRangeAt(0).deleteContents();
      syncSelectedVariableChips(editor);
      syncAndNotify();
    },
    [syncAndNotify]
  );

  const handlePaste = React.useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      e.preventDefault();
      const text = e.clipboardData.getData('text/plain');
      if (!text) return;

      insertFragmentAtCaret(editor, buildEditorContent(text, variableMap));
      syncSelectedVariableChips(editor);
      closeDropdown();
      closeToolbarFollowUp();
      syncAndNotify();
    },
    [closeDropdown, closeToolbarFollowUp, syncAndNotify, variableMap]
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
        if (dropdown.mode !== 'followUp') closeDropdown();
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
        setToolbarFloatingListNavigationSource('pointer');
        setToolbarFollowUp({
          isOpen: true,
          variableId,
          selectedIndex: 0,
          anchorRect: {
            top: rect.bottom + 4,
            left: getFloatingDropdownLeftPx(
              rect,
              getResolvedTextDirection(editor)
            )
          }
        });
      } else {
        insertChipAtCaret(editor, createChipNode(variable.id, variable.label));
        syncAndNotify();
      }
    },
    [variableMap, syncAndNotify]
  );

  const setDropdownSelectedIndex = React.useCallback((index: number) => {
    setDropdownFloatingListNavigationSource('pointer');
    setDropdown((prev) => ({ ...prev, selectedIndex: index }));
  }, []);

  const setToolbarFollowUpSelectedIndex = React.useCallback((index: number) => {
    setToolbarFloatingListNavigationSource('pointer');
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
    handleMouseDown,
    handleKeyDown,
    handleCopy,
    handleCut,
    handlePaste,
    handleBlur,
    selectItem,
    selectToolbarFollowUpItem,
    insertVariableFromToolbar,
    closeDropdown,
    closeToolbarFollowUp,
    setDropdownSelectedIndex,
    setToolbarFollowUpSelectedIndex,
    dropdownFloatingListNavigationSource,
    toolbarFloatingListNavigationSource
  };
}
