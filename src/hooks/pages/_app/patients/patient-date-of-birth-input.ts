import * as React from 'react';
import {
  type FlexibleParseResult,
  parseFlexibleMonthDayInYear
} from '@/schemas/common/date-time-picker';
import type { PatientFormSchema } from '@/schemas/pages/_app/patients/patient-dialog';
import type { UseFormReturn } from 'react-hook-form';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { useAgePicker } from '@/hooks/common/age-picker';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';
import {
  type FloatingPickerPosition,
  getFloatingPickerPosition,
  resolveFloatingPickerDirection
} from '@/utils/common/floating-picker';

const PICKER_WIDTH = 296;
const MONTH_DAY_PICKER_HEIGHT = 396;
const YEAR_PICKER_HEIGHT = 348;
const MONTH_DAY_CANONICAL_YEAR = 2000;
const MIN_YEAR = 1800;

function stripToMonthDayPart(source: Date): Date {
  return new Date(MONTH_DAY_CANONICAL_YEAR, source.getMonth(), source.getDate());
}

function isSameCalendarDate(
  a: Date | null | undefined,
  b: Date | null | undefined
) {
  if (!a || !b) return !a && !b;

  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function assembleAgePickerPreviewValue(
  monthDay: Date | null | undefined,
  yearPart: number | null | undefined
): Date | null {
  const md = monthDay ?? null;
  const y = yearPart ?? null;
  if (md != null && y != null) {
    return new Date(y, md.getMonth(), md.getDate());
  }
  if (md != null && y == null) {
    const now = new Date();

    return new Date(now.getFullYear(), md.getMonth(), md.getDate());
  }
  if (md == null && y != null) {
    return new Date(y, 0, 1);
  }

  return null;
}

function assembleCombinedDateOfBirth(
  monthDay: Date | null | undefined,
  yearPart: number | null | undefined
): Date | null {
  if (!monthDay || yearPart === null || yearPart === undefined) return null;

  return new Date(yearPart, monthDay.getMonth(), monthDay.getDate());
}

function formatMonthDayCommittedDisplay(
  monthDay: Date | null | undefined,
  localeTag: string
): string {
  if (!monthDay) return '';

  if (localeTag.startsWith('ar')) {
    return monthDay.toLocaleDateString('ar-SA', {
      month: 'long',
      day: 'numeric',
      ...withLatinNumeralsIfArabic(localeTag)
    });
  }

  return monthDay.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long'
  });
}

function useAgePickerOverlayState(params: {
  open: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  pickerHeight: number;
  onClose: () => void;
}) {
  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<FloatingPickerPosition | null>(
    null
  );

  React.useEffect(() => {
    if (params.open) {
      setIsVisible(true);
      setShouldAnimate(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setShouldAnimate(true);
        });
      });
    }
  }, [params.open]);

  React.useLayoutEffect(() => {
    if (params.open) {
      const viewportPosition = getFloatingPickerPosition({
        triggerElement: params.triggerRef.current,
        pickerHeight: params.pickerHeight,
        pickerWidth: PICKER_WIDTH
      });
      if (viewportPosition) {
        setPosition(viewportPosition);
      }
    }
  }, [params.open, params.pickerHeight, params.triggerRef]);

  const handleAnimationEnd = React.useCallback(
    (e: React.TransitionEvent) => {
      if (e.propertyName !== 'opacity') return;
      if (!params.open) {
        setIsVisible(false);
        setPosition(null);
      }
    },
    [params.open]
  );

  useHotkey(
    'Escape',
    () => {
      params.onClose();
    },
    {
      enabled: params.open,
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  return {
    isVisible,
    shouldAnimate,
    pickerRef,
    position,
    handleAnimationEnd
  };
}

export interface UsePatientDateOfBirthInputProps {
  form: UseFormReturn<PatientFormSchema>;
  error?: boolean;
  disabled?: boolean;
  forceTextStart?: boolean;
}

export function usePatientDateOfBirthInput(props: UsePatientDateOfBirthInputProps) {
  const { i18n } = useTranslation();
  const [monthDayOpen, setMonthDayOpen] = React.useState(false);
  const [yearOpen, setYearOpen] = React.useState(false);
  const pickerAnyOpen = monthDayOpen || yearOpen;

  const monthDayTriggerRef = React.useRef<HTMLDivElement>(null);
  const yearTriggerRef = React.useRef<HTMLDivElement>(null);

  const [monthDayFocused, setMonthDayFocused] = React.useState(false);
  const [yearFocused, setYearFocused] = React.useState(false);
  const [draftMonthDay, setDraftMonthDay] = React.useState('');
  const [draftYear, setDraftYear] = React.useState('');
  const [monthDayInputError, setMonthDayInputError] = React.useState(false);
  const [yearInputError, setYearInputError] = React.useState(false);

  const localeTag = i18n.language === 'ar' ? 'ar-SA' : 'en-US';
  const monthDayStored = props.form.watch('dateOfBirthMonthDay');
  const yearStored = props.form.watch('dateOfBirthYear');

  const previewValue = React.useMemo(
    () => assembleAgePickerPreviewValue(monthDayStored, yearStored),
    [monthDayStored, yearStored]
  );

  const agePicker = useAgePicker({
    value: previewValue ?? null,
    locale: localeTag,
    open: pickerAnyOpen
  });

  React.useEffect(() => {
    const next = assembleCombinedDateOfBirth(monthDayStored, yearStored);
    const current = props.form.getValues('dateOfBirth');
    if (isSameCalendarDate(next ?? null, current ?? null)) return;

    props.form.setValue('dateOfBirth', next ?? null, {
      shouldValidate: false,
      shouldDirty: true
    });
  }, [monthDayStored, yearStored, props.form]);

  const directionMonth = resolveFloatingPickerDirection(
    monthDayTriggerRef.current,
    i18n.dir() as 'ltr' | 'rtl'
  );
  const directionYear = resolveFloatingPickerDirection(
    yearTriggerRef.current,
    i18n.dir() as 'ltr' | 'rtl'
  );

  const monthDayDisplayText = formatMonthDayCommittedDisplay(
    monthDayStored ?? null,
    localeTag
  );
  const yearDisplayText =
    yearStored != null ? String(yearStored) : '';

  React.useEffect(() => {
    if (!monthDayFocused) {
      setDraftMonthDay(monthDayDisplayText);
    }
  }, [monthDayDisplayText, monthDayFocused]);

  React.useEffect(() => {
    if (!yearFocused) {
      setDraftYear(yearDisplayText);
    }
  }, [yearDisplayText, yearFocused]);

  const closePickers = React.useCallback(() => {
    setMonthDayOpen(false);
    setYearOpen(false);
  }, []);

  const handleApplyMonthOverlay = React.useCallback(() => {
    const finalDate = agePicker.getFinalDate();
    if (!finalDate) return;

    const md = stripToMonthDayPart(finalDate);
    props.form.setValue('dateOfBirthMonthDay', md, {
      shouldValidate: false,
      shouldDirty: true
    });
    requestAnimationFrame(() => {
      closePickers();
    });
  }, [agePicker, closePickers, props.form]);

  const handleApplyYearOverlay = React.useCallback(() => {
    const finalDate = agePicker.getFinalDate();
    if (!finalDate) return;

    const y = finalDate.getFullYear();
    props.form.setValue('dateOfBirthYear', y, {
      shouldValidate: false,
      shouldDirty: true
    });
    requestAnimationFrame(() => {
      closePickers();
    });
  }, [agePicker, closePickers, props.form]);

  const handleApplyPickerShortcut = React.useCallback(() => {
    if (monthDayOpen) {
      handleApplyMonthOverlay();

      return;
    }
    handleApplyYearOverlay();
  }, [handleApplyMonthOverlay, handleApplyYearOverlay, monthDayOpen]);

  useDialogSubmit({
    open: pickerAnyOpen,
    onSubmit: handleApplyPickerShortcut,
    isDisabled: () => {
      const activeElement = document.activeElement;
      if (activeElement?.tagName === 'INPUT') return true;

      return false;
    }
  });

  const monthDayOverlay = useAgePickerOverlayState({
    open: monthDayOpen,
    triggerRef: monthDayTriggerRef,
    pickerHeight: MONTH_DAY_PICKER_HEIGHT,
    onClose: closePickers
  });

  const yearOverlay = useAgePickerOverlayState({
    open: yearOpen,
    triggerRef: yearTriggerRef,
    pickerHeight: YEAR_PICKER_HEIGHT,
    onClose: closePickers
  });

  const handlePreviewMonthDay = React.useCallback(
    (input: string) => agePicker.handleFlexibleMonthDayInput(input),
    [agePicker]
  );

  const handleCommitMonthDay = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseFlexibleMonthDayInYear(
        input,
        agePicker.lockedYear,
        agePicker.currentMonth
      );
      if (!parsed || parsed.getFullYear() !== agePicker.lockedYear) {
        return { ok: false };
      }

      agePicker.handleFlexibleMonthDayInput(input);

      const canon = stripToMonthDayPart(parsed);
      const prev = props.form.getValues('dateOfBirthMonthDay');
      const changed = !isSameCalendarDate(prev ?? null, canon);
      if (changed) {
        props.form.setValue('dateOfBirthMonthDay', canon, {
          shouldValidate: false,
          shouldDirty: true
        });
      }

      return { ok: true, changed: !!changed };
    },
    [agePicker, props.form]
  );

  const handleClearMonthDay = React.useCallback(() => {
    const prev = props.form.getValues('dateOfBirthMonthDay');
    const changed = prev != null;
    if (changed) {
      props.form.setValue('dateOfBirthMonthDay', null, {
        shouldValidate: false,
        shouldDirty: true
      });
    }

    return changed;
  }, [props.form]);

  const handleCommitYear = React.useCallback(
    (input: string): FlexibleParseResult => {
      const trimmed = input.trim();
      if (!/^\d{4}$/.test(trimmed)) {
        return { ok: false };
      }

      const year = parseInt(trimmed, 10);
      if (year < MIN_YEAR || year > 9999) {
        return { ok: false };
      }

      agePicker.handleFlexibleYearInput(trimmed);

      const prev = props.form.getValues('dateOfBirthYear');
      const changed = prev !== year;
      if (changed) {
        props.form.setValue('dateOfBirthYear', year, {
          shouldValidate: false,
          shouldDirty: true
        });
      }

      return { ok: true, changed: !!changed };
    },
    [agePicker, props.form]
  );

  const handleClearYear = React.useCallback(() => {
    const prev = props.form.getValues('dateOfBirthYear');
    const changed = prev != null;
    if (changed) {
      props.form.setValue('dateOfBirthYear', null, {
        shouldValidate: false,
        shouldDirty: true
      });
    }

    return changed;
  }, [props.form]);

  const commitMonthDayDraft = React.useCallback(() => {
    const trimmed = draftMonthDay.trim();
    if (!trimmed) {
      const changed = handleClearMonthDay();
      setMonthDayInputError(false);

      return { ok: true, changed } as const;
    }

    const result = handleCommitMonthDay(trimmed);
    setMonthDayInputError(!result.ok);
    if (result.ok) {
      const md = props.form.getValues('dateOfBirthMonthDay');
      const formatted = formatMonthDayCommittedDisplay(md ?? null, localeTag);
      setDraftMonthDay(formatted);
    }

    return result;
  }, [
    draftMonthDay,
    handleClearMonthDay,
    handleCommitMonthDay,
    localeTag,
    props.form
  ]);

  const commitYearDraft = React.useCallback(() => {
    const trimmed = draftYear.trim();
    if (!trimmed) {
      const changed = handleClearYear();
      setYearInputError(false);

      return { ok: true, changed } as const;
    }

    const result = handleCommitYear(trimmed);
    setYearInputError(!result.ok);
    if (result.ok) {
      const y = props.form.getValues('dateOfBirthYear');
      setDraftYear(y != null ? String(y) : '');
    }

    return result;
  }, [draftYear, handleClearYear, handleCommitYear, props.form]);

  const visibleMonthDay = monthDayFocused ? draftMonthDay : monthDayDisplayText;
  const visibleYear = yearFocused ? draftYear : yearDisplayText;

  const openMonthDayPicker = React.useCallback(() => {
    if (props.disabled) return;
    setYearOpen(false);
    setMonthDayOpen(true);
  }, [props.disabled]);

  const openYearPicker = React.useCallback(() => {
    if (props.disabled) return;
    setMonthDayOpen(false);
    setYearOpen(true);
  }, [props.disabled]);

  const monthDayKeyDownCapture = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;

      const result = commitMonthDayDraft();
      if (!result.ok || result.changed) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [commitMonthDayDraft]
  );

  const yearKeyDownCapture = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;

      const result = commitYearDraft();
      if (!result.ok || result.changed) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [commitYearDraft]
  );

  const monthDayChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.target.value;
      setDraftMonthDay(nextValue);
      setMonthDayInputError(false);

      const trimmed = nextValue.trim();
      if (trimmed) {
        handlePreviewMonthDay(trimmed);
      }
    },
    [handlePreviewMonthDay]
  );

  const yearChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.target.value;
      setDraftYear(nextValue);
      setYearInputError(false);

      const trimmed = nextValue.trim();
      if (trimmed) {
        agePicker.handleFlexibleYearInput(trimmed);
      }
    },
    [agePicker]
  );

  const monthDayBlur = React.useCallback(() => {
    setMonthDayFocused(false);

    const trimmed = draftMonthDay.trim();
    if (!trimmed) {
      handleClearMonthDay();
      setMonthDayInputError(false);

      return;
    }

    const result = handleCommitMonthDay(trimmed);
    setMonthDayInputError(false);
    if (!result.ok) {
      setDraftMonthDay(monthDayDisplayText);
    }
  }, [
    draftMonthDay,
    handleClearMonthDay,
    handleCommitMonthDay,
    monthDayDisplayText
  ]);

  const yearBlur = React.useCallback(() => {
    setYearFocused(false);

    const trimmed = draftYear.trim();
    if (!trimmed) {
      handleClearYear();
      setYearInputError(false);

      return;
    }

    const result = handleCommitYear(trimmed);
    setYearInputError(false);
    if (!result.ok) {
      setDraftYear(yearDisplayText);
    }
  }, [
    draftYear,
    handleClearYear,
    handleCommitYear,
    yearDisplayText
  ]);

  const monthDayFocus = React.useCallback(() => {
    setMonthDayFocused(true);
    setDraftMonthDay(monthDayDisplayText);
    setMonthDayInputError(false);
  }, [monthDayDisplayText]);

  const yearFocus = React.useCallback(() => {
    setYearFocused(true);
    setDraftYear(yearDisplayText);
    setYearInputError(false);
  }, [yearDisplayText]);

  const monthDayDataInvalid =
    props.error === true || monthDayInputError === true;
  const yearDataInvalid = props.error === true || yearInputError === true;

  return {
    agePicker,
    monthDayTriggerRef,
    yearTriggerRef,
    monthDayOpen,
    yearOpen,
    pickerAnyOpen,
    closePickers,
    handleApplyMonthOverlay,
    handleApplyYearOverlay,
    handleCancelPicker: closePickers,
    monthDayOverlay,
    yearOverlay,
    directionMonth,
    directionYear,
    openMonthDayPicker,
    openYearPicker,
    monthDayInputProps: {
      value: visibleMonthDay,
      onChange: monthDayChange,
      onBlur: monthDayBlur,
      onFocus: monthDayFocus,
      onKeyDownCapture: monthDayKeyDownCapture,
      inputMode: 'text' as const,
      autoComplete: 'off' as const,
      spellCheck: false,
      disabled: props.disabled,
      variant: monthDayDataInvalid ? ('error' as const) : undefined,
      'data-invalid':
        monthDayDataInvalid === true ? (true as const) : undefined
    },
    yearInputProps: {
      value: visibleYear,
      onChange: yearChange,
      onBlur: yearBlur,
      onFocus: yearFocus,
      onKeyDownCapture: yearKeyDownCapture,
      inputMode: 'numeric' as const,
      autoComplete: 'off' as const,
      spellCheck: false,
      disabled: props.disabled,
      variant: yearDataInvalid ? ('error' as const) : undefined,
      'data-invalid': yearDataInvalid === true ? (true as const) : undefined
    },
    forceTextStart: props.forceTextStart
  };
}

export type PatientDateOfBirthInputHook = ReturnType<
  typeof usePatientDateOfBirthInput
>;
