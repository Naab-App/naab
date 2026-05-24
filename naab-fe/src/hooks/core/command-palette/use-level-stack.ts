import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { ROOT_LEVEL } from '@/hooks/core/command-palette/constants';
import type {
  CommandPaletteLevelStackEntry,
  CommandPaletteSelectionRestore
} from '@/hooks/core/command-palette/types';
import { useDialogsStore } from '@/stores/dialogs/store';

export function useCommandPaletteLevelStack() {
  const router = useRouter();
  const closeDialog = useDialogsStore((state) => state.close);
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const commandPaletteOpenOptions = useDialogsStore((state) =>
    state.getData('commandPalette')
  );

  const close = useCallback(() => closeDialog('commandPalette'), [closeDialog]);
  const initialAutoOpenQuery = commandPaletteOpenOptions?.initialQuery;
  const autoOpenBypassConsumedRef = useRef(false);

  const [levelStack, setLevelStack] = useState<CommandPaletteLevelStackEntry[]>(
    [{ level: ROOT_LEVEL }]
  );
  const [selectionRestore, setSelectionRestore] =
    useState<CommandPaletteSelectionRestore>({ key: 0 });
  const selectedIdRef = useRef<string | undefined>(undefined);

  const currentLevel = levelStack[levelStack.length - 1]?.level ?? ROOT_LEVEL;
  const currentLevelStackIndex = Math.max(levelStack.length - 1, 0);
  const levelScrollTopsRef = useRef<number[]>([0]);
  const currentLevelStackIndexRef = useRef(currentLevelStackIndex);
  currentLevelStackIndexRef.current = currentLevelStackIndex;

  useEffect(() => {
    autoOpenBypassConsumedRef.current = false;
    if (!isOpen) {
      return;
    }
    levelScrollTopsRef.current = [0];
    setLevelStack([
      {
        level: {
          ...ROOT_LEVEL,
          query: initialAutoOpenQuery ?? ''
        }
      }
    ]);
    selectedIdRef.current = undefined;
    setSelectionRestore((current) => ({ key: current.key + 1 }));
  }, [isOpen, initialAutoOpenQuery]);

  const updateCurrentLevel = useCallback(
    (
      updater: (level: CommandPaletteLevelState) => CommandPaletteLevelState
    ) => {
      setLevelStack((prev) => {
        const existing = prev.length ? prev : [{ level: ROOT_LEVEL }];
        const currentEntry = existing[existing.length - 1] ?? {
          level: ROOT_LEVEL
        };
        const next = updater(currentEntry.level);

        return [...existing.slice(0, -1), { ...currentEntry, level: next }];
      });
    },
    []
  );

  const setQuery = useCallback(
    (value: string) => {
      autoOpenBypassConsumedRef.current = true;
      levelScrollTopsRef.current[currentLevelStackIndexRef.current] = 0;
      updateCurrentLevel((level) => ({ ...level, query: value }));
    },
    [updateCurrentLevel]
  );

  const saveCurrentLevelScrollTop = useCallback((scrollTop: number) => {
    levelScrollTopsRef.current[currentLevelStackIndexRef.current] = scrollTop;
  }, []);

  const pushLevel = useCallback((next: CommandPaletteLevelState) => {
    const nextStackIndex = currentLevelStackIndexRef.current + 1;
    levelScrollTopsRef.current = levelScrollTopsRef.current.slice(
      0,
      nextStackIndex
    );
    levelScrollTopsRef.current[nextStackIndex] = 0;

    setLevelStack((prev) => {
      const updated = prev.map((entry, index) =>
        index === prev.length - 1
          ? { ...entry, savedSelectedId: selectedIdRef.current }
          : entry
      );

      return [...updated, { level: next }];
    });
    selectedIdRef.current = undefined;
    setSelectionRestore((current) => ({ key: current.key + 1 }));
  }, []);

  const goBack = useCallback(() => {
    if (levelStack.length <= 1) {
      return;
    }

    const parentStack = levelStack.slice(0, -1);
    const parentEntry = parentStack[parentStack.length - 1];
    levelScrollTopsRef.current = levelScrollTopsRef.current.slice(
      0,
      parentStack.length
    );
    selectedIdRef.current = undefined;
    setLevelStack(parentStack.length ? parentStack : [{ level: ROOT_LEVEL }]);
    setSelectionRestore((current) => ({
      key: current.key + 1,
      selectedId: parentEntry?.savedSelectedId
    }));
  }, [levelStack]);

  const canGoBack = levelStack.length > 1;

  const levelNavigators = useMemo(
    () => ({
      patients: () => pushLevel({ type: 'patients', query: '' }),
      settings: () => pushLevel({ type: 'settings', query: '' }),
      sales: () => pushLevel({ type: 'sales', query: '' }),
      staff: () => pushLevel({ type: 'staff', query: '' }),
      entityList: (entityType: EntityActionType) =>
        pushLevel({ type: 'entityList', entityType, query: '' })
    }),
    [pushLevel]
  );

  const openPatientTabsLevel = useCallback(
    (params: { patientId: string; patientName: string }) => {
      pushLevel({
        type: 'patientTabs',
        patientId: params.patientId,
        patientName: params.patientName,
        query: ''
      });
    },
    [pushLevel]
  );

  const navigateToPatient = useCallback(
    (patientId: string) => {
      close();
      router.navigate({
        to: '/patients/$patientId',
        params: { patientId }
      });
    },
    [close, router]
  );

  const navigateToStaffMember = useCallback(
    (memberId: string) => {
      close();
      router.navigate({
        to: '/staff',
        search: { memberId }
      });
    },
    [close, router]
  );

  const levelRetentionKey =
    currentLevel.type === 'patientTabs'
      ? `patientTabs:${currentLevel.patientId}`
      : currentLevel.type === 'entityList'
        ? `entityList:${currentLevel.entityType}`
        : currentLevel.type;

  const listScrollRestorationKey = `${currentLevelStackIndex}:${levelRetentionKey}:${currentLevel.query}`;
  const listScrollTop = levelScrollTopsRef.current[currentLevelStackIndex] ?? 0;

  return {
    close,
    currentLevel,
    currentLevelStackIndex,
    setQuery,
    pushLevel,
    goBack,
    canGoBack,
    levelNavigators,
    openPatientTabsLevel,
    navigateToPatient,
    navigateToStaffMember,
    selectionRestore,
    selectedIdRef,
    levelScrollTopsRef,
    currentLevelStackIndexRef,
    autoOpenBypassConsumedRef,
    initialAutoOpenQuery,
    levelRetentionKey,
    listScrollRestorationKey,
    listScrollTop,
    saveCurrentLevelScrollTop
  };
}
