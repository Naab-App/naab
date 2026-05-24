export const VARIABLE_TOKEN_PARSE_PATTERN =
  /(?:@|\$)([a-z_]+)(?::([^\s@$]+))?/g;

export interface VariableChipSource {
  id: string;
  label: string;
  followUpItems?: ReadonlyArray<{ id: string; label: string }>;
}

interface DropdownPosition {
  top: number;
  left: number;
}

export interface VariableTriggerInfo {
  query: string;
  triggerNode: Text;
  triggerOffset: number;
  cursorOffset: number;
}

const VARIABLE_CHIP_SELECTOR = 'span[data-variable]';
const VARIABLE_TRIGGER_CHAR = '@';

const CHIP_CLASSES =
  'inline-flex items-center rounded-md border border-border-default bg-background-surface text-text-secondary px-1.5 py-0.5 text-xs font-medium mx-0.5 cursor-default whitespace-nowrap align-middle leading-normal data-[selected=true]:border-primary';

const FLOATING_VARIABLE_LIST_MIN_WIDTH_PX = 224;
const FLOATING_PANEL_VIEWPORT_PADDING = 16;

export function createChipNode(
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

export function serializeEditorContent(editor: HTMLDivElement): string {
  return serializeNodes(editor.childNodes);
}

function appendTextSegment(parent: Node, text: string) {
  text.split('\n').forEach((line, i) => {
    if (i > 0) parent.appendChild(document.createElement('br'));
    if (line) parent.appendChild(document.createTextNode(line));
  });
}

export function normalizeVariableSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_\s]+/g, ' ')
    .trim();
}

export function buildEditorContent(
  value: string,
  variableMap: Map<string, VariableChipSource>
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

export function findVariableTrigger(
  editor: HTMLDivElement,
  options: { allowSingleSpaces?: boolean } = {}
): VariableTriggerInfo | null {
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

export function getResolvedTextDirection(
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

export function getFloatingDropdownLeftPx(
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

export function getDropdownPosition(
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

export function clearTriggerText(info: VariableTriggerInfo): void {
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

export function insertChipAtCaret(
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

export function insertFragmentAtCaret(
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

export function syncSelectedVariableChips(editor: HTMLDivElement): void {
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

export function getEventVariableChip(
  editor: HTMLDivElement,
  target: EventTarget | null
): HTMLSpanElement | null {
  if (!(target instanceof HTMLElement)) return null;
  const chip = target.closest<HTMLSpanElement>(VARIABLE_CHIP_SELECTOR);

  return chip && editor.contains(chip) ? chip : null;
}

export function selectVariableChip(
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

export function getSerializedSelection(editor: HTMLDivElement): string {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return '';

  const range = selection.getRangeAt(0);
  if (range.collapsed || !doesRangeIntersectNode(range, editor)) return '';

  return serializeNodes(range.cloneContents().childNodes);
}
