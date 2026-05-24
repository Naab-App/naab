import * as React from 'react';
import {
  buildEditorContent,
  clearTriggerText,
  createChipNode,
  findVariableTrigger,
  getDropdownPosition,
  getEventVariableChip,
  getFloatingDropdownLeftPx,
  getResolvedTextDirection,
  getSerializedSelection,
  insertChipAtCaret,
  insertFragmentAtCaret,
  normalizeVariableSearchText,
  selectVariableChip,
  serializeEditorContent,
  syncSelectedVariableChips,
  VARIABLE_TOKEN_PARSE_PATTERN
} from '@/hooks/common/variable-textarea-editor';
import {
  handleOpenListKeyboard,
  useClampSelectedIndex
} from '@/hooks/common/variable-textarea-list-keyboard';

export { VARIABLE_TOKEN_PARSE_PATTERN };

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

export function useVariableTextarea(props: VariableTextareaPropsHook) {
  const editorRef = React.useRef<HTMLDivElement>(null);
  const lastValueRef = React.useRef(props.value);
  const triggerInfoRef = React.useRef<ReturnType<typeof findVariableTrigger>>(null);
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

    const needsInitialContent =
      editor.childNodes.length === 0 && Boolean(props.value);
    const externalValueChanged = props.value !== lastValueRef.current;

    if (!needsInitialContent && !externalValueChanged) return;

    if (!needsInitialContent && externalValueChanged) {
      const currentSerialized = serializeEditorContent(editor);
      if (props.value === currentSerialized) {
        lastValueRef.current = props.value;

        return;
      }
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
