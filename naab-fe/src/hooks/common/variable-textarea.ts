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

/**
 * Matches `@var` (current) and `$var` (legacy pasted / stored) plus optional `:metadata`.
 */
export const VARIABLE_TOKEN_PARSE_PATTERN =
  /(?:@|\$)([a-z_]+)(?::([^\s@$]+))?/g;

const CHIP_CLASSES =
  'inline-flex items-center rounded-md border border-border-default bg-background-surface text-text-secondary px-1.5 py-0.5 text-xs font-medium mx-0.5 cursor-default whitespace-nowrap align-middle leading-normal data-[selected=true]:border-primary';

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

function serializeNodes(nodes: NodeListOf<ChildNode>): string {
  let result = '';
  let isFirstBlock = true;

  function walk(childNodes: NodeListOf<ChildNode>) {
    for (const node of Array.from(childNodes)) {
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
  }

  walk(nodes);

  return result;
}

function serializeEditorContent(editor: HTMLDivElement): string {
  return serializeNodes(editor.childNodes);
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

function findVariableTrigger(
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
  const triggerIndex = beforeCursor.lastIndexOf(VARIABLE_TRIGGER_CHAR);

  if (triggerIndex === -1) return null;

  const charBefore = triggerIndex === 0 ? null : text[triggerIndex - 1];
  if (charBefore !== null && !/\s/u.test(charBefore)) {
    return null;
  }

  const query = beforeCursor.slice(triggerIndex + 1).replace(/\u200B/g, '');
  if (options.allowSingleSpaces) {
    if (/[\t\n\r]/.test(query) || / {2,}/.test(query)) return null;
  } else if (/\s/.test(query)) {
    return null;
  }

  return {
    query,
    triggerNode: node as Text,
    triggerOffset: triggerIndex,
    cursorOffset: offset
  };
}

const FLOATING_VARIABLE_LIST_MIN_WIDTH_PX = 224;
const FLOATING_PANEL_VIEWPORT_PADDING = 16;

function getResolvedTextDirection(
  anchorElement?: HTMLElement | null
): 'ltr' | 'rtl' {
  if (typeof document === 'undefined') {
    return 'ltr';
  }

  let el: HTMLElement | null | undefined = anchorElement;
  while (el) {
    const dirAttr = el.getAttribute('dir');
    if (dirAttr === 'rtl') {
      return 'rtl';
    }
    if (dirAttr === 'ltr') {
      return 'ltr';
    }
    el = el.parentElement ?? undefined;
  }

  const fromComputed = anchorElement
    ? getComputedStyle(anchorElement).direction
    : '';
  if (fromComputed === 'rtl') {
    return 'rtl';
  }
  if (fromComputed === 'ltr') {
    return 'ltr';
  }

  const docDir = document.documentElement.dir || document.body?.dir;
  if (docDir === 'rtl') {
    return 'rtl';
  }

  return 'ltr';
}

function getFloatingDropdownLeftPx(
  referenceRect: DOMRect,
  direction: 'ltr' | 'rtl'
): number {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const estimatedWidth = FLOATING_VARIABLE_LIST_MIN_WIDTH_PX;
  const pad = FLOATING_PANEL_VIEWPORT_PADDING;

  let left =
    direction === 'rtl'
      ? referenceRect.right - estimatedWidth
      : referenceRect.left;

  left = Math.max(pad, Math.min(left, vw - estimatedWidth - pad));

  return left;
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

  const useEditorHorizontalFallback =
    rect.height === 0 && rect.width === 0 && rect.top === 0;

  if (useEditorHorizontalFallback) {
    top = editorRect.bottom + 4;
  } else {
    top = rect.bottom + 4;
  }

  const maxHeight = 256;
  if (top + maxHeight > window.innerHeight - 16) {
    const baseTop = rect.top === 0 ? editorRect.top : rect.top;
    top = baseTop - maxHeight - 4;
  }

  const horizontalAnchorRect = useEditorHorizontalFallback ? editorRect : rect;
  const direction = getResolvedTextDirection(editor);
  const left = getFloatingDropdownLeftPx(horizontalAnchorRect, direction);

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
    editor.appendChild(chip);
    placeCaretAfter(chip);

    return;
  }

  const range = selection.getRangeAt(0);
  if (!range.collapsed) range.deleteContents();

  range.insertNode(chip);
  placeCaretAfter(chip);
}

function insertFragmentAtCaret(
  editor: HTMLDivElement,
  fragment: DocumentFragment
): void {
  const selection = window.getSelection();
  const insertedNodes = Array.from(fragment.childNodes);

  if (insertedNodes.length === 0) {
    return;
  }

  const lastInserted = insertedNodes[insertedNodes.length - 1];

  if (
    !selection ||
    selection.rangeCount === 0 ||
    !editor.contains(selection.anchorNode)
  ) {
    for (const node of insertedNodes) {
      editor.appendChild(node);
    }
    placeCaretAfter(lastInserted);

    return;
  }

  const range = selection.getRangeAt(0);
  if (!range.collapsed) range.deleteContents();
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
  if (!selection || selection.rangeCount === 0) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (range.collapsed || !doesRangeIntersectNode(range, editor)) {
    return null;
  }

  return range;
}

function syncSelectedVariableChips(editor: HTMLDivElement): void {
  const range = getSelectedVariableChipsRange(editor);
  const chips = editor.querySelectorAll<HTMLSpanElement>(
    VARIABLE_CHIP_SELECTOR
  );

  chips.forEach((chip) => {
    if (range && doesRangeIntersectNode(range, chip)) {
      chip.dataset.selected = 'true';

      return;
    }

    delete chip.dataset.selected;
  });
}

function getEventVariableChip(
  editor: HTMLDivElement,
  target: EventTarget | null
): HTMLSpanElement | null {
  if (!(target instanceof HTMLElement)) {
    return null;
  }

  const chip = target.closest<HTMLSpanElement>(VARIABLE_CHIP_SELECTOR);
  if (!chip || !editor.contains(chip)) {
    return null;
  }

  return chip;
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
  if (!selection || selection.rangeCount === 0) {
    return '';
  }

  const range = selection.getRangeAt(0);
  if (range.collapsed || !doesRangeIntersectNode(range, editor)) {
    return '';
  }

  return serializeNodes(range.cloneContents().childNodes);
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
    const variable = variableMap.get(toolbarFollowUp.variableId);

    return variable?.followUpItems ?? [];
  }, [toolbarFollowUp.variableId, variableMap]);

  React.useLayoutEffect(() => {
    if (!dropdown.isOpen) {
      return;
    }

    const length = dropdownItems.length;
    if (length === 0) {
      return;
    }

    setDropdown((prev) => {
      const nextIndex = Math.min(prev.selectedIndex, length - 1);
      if (nextIndex === prev.selectedIndex) {
        return prev;
      }

      return { ...prev, selectedIndex: nextIndex };
    });
  }, [dropdown.isOpen, dropdownItems.length]);

  React.useLayoutEffect(() => {
    if (!toolbarFollowUp.isOpen) {
      return;
    }

    const length = toolbarFollowUpItems.length;
    if (length === 0) {
      return;
    }

    setToolbarFollowUp((prev) => {
      const nextIndex = Math.min(prev.selectedIndex, length - 1);
      if (nextIndex === prev.selectedIndex) {
        return prev;
      }

      return { ...prev, selectedIndex: nextIndex };
    });
  }, [toolbarFollowUp.isOpen, toolbarFollowUpItems.length]);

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
        const items = toolbarFollowUpItems;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          setToolbarFloatingListNavigationSource('keyboard');
          setToolbarFollowUp((prev) => ({
            ...prev,
            selectedIndex: Math.min(prev.selectedIndex + 1, items.length - 1)
          }));

          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopPropagation();
          setToolbarFloatingListNavigationSource('keyboard');
          setToolbarFollowUp((prev) => ({
            ...prev,
            selectedIndex: Math.max(prev.selectedIndex - 1, 0)
          }));

          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          setToolbarFloatingListNavigationSource('keyboard');
          const item = items[toolbarFollowUp.selectedIndex];
          if (item) selectToolbarFollowUpItem(item);

          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setToolbarFloatingListNavigationSource('keyboard');
          closeToolbarFollowUp();

          return;
        }
      }

      if (dropdown.isOpen) {
        const count = dropdownItems.length;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          setDropdownFloatingListNavigationSource('keyboard');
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
          setDropdownFloatingListNavigationSource('keyboard');
          setDropdown((prev) => ({
            ...prev,
            selectedIndex: Math.max(prev.selectedIndex - 1, 0)
          }));

          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          e.stopPropagation();
          setDropdownFloatingListNavigationSource('keyboard');
          selectItem(dropdown.selectedIndex);

          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setDropdownFloatingListNavigationSource('keyboard');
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
      if (!selection || selection.rangeCount === 0) return;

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
        const dir = getResolvedTextDirection(editor);
        setToolbarFloatingListNavigationSource('pointer');
        setToolbarFollowUp({
          isOpen: true,
          variableId,
          selectedIndex: 0,
          anchorRect: {
            top: rect.bottom + 4,
            left: getFloatingDropdownLeftPx(rect, dir)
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
