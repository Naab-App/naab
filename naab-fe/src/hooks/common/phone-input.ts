import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import {
  COUNTRIES,
  type Country,
  findCountryByDialCode,
  getDefaultCountry
} from '@/constants/common/countries';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';

interface PhoneInputPropsHook {
  defaultCountryCode?: string;
  value?: string;
  onChange?: (value: string) => void;
}

export function usePhoneInput(props: PhoneInputPropsHook) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(
    () =>
      COUNTRIES.find((country) => country.code === props.defaultCountryCode) ??
      getDefaultCountry()
  );
  const [phoneNumber, setPhoneNumber] = useState('');
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(
    null
  );
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const getCountryLabel = useCallback(
    (country: Country, lng?: string) =>
      String(t(`countries.${country.code}` as never, { lng })),
    [t]
  );

  const filteredCountries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return COUNTRIES;

    return COUNTRIES.filter(
      (country) =>
        getCountryLabel(country).toLowerCase().includes(query) ||
        getCountryLabel(country, 'en').toLowerCase().includes(query) ||
        getCountryLabel(country, 'ar').toLowerCase().includes(query) ||
        country.dialCode.includes(query) ||
        country.code.toLowerCase().includes(query)
    );
  }, [getCountryLabel, searchQuery]);

  const virtualizer = useVirtualizer({
    count: filteredCountries.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => 44,
    overscan: 5
  });

  const handleCountrySelect = useCallback(
    (country: Country) => {
      setSelectedCountry(country);
      setIsOpen(false);
      setSearchQuery('');
      setHighlightedIndex(0);
      if (props.onChange && phoneNumber) {
        props.onChange(`${country.dialCode}${phoneNumber}`);
      }
    },
    [phoneNumber, props.onChange]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isOpen) return;

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        setHighlightedIndex((previous) => {
          const next = Math.min(
            Math.max(previous + delta, 0),
            filteredCountries.length - 1
          );
          virtualizer.scrollToIndex(next);

          return next;
        });

        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        const country = filteredCountries[highlightedIndex];
        if (country) handleCountrySelect(country);
      }
    },
    [
      filteredCountries,
      handleCountrySelect,
      highlightedIndex,
      isOpen,
      virtualizer
    ]
  );

  const handlePhoneNumberChange = useCallback(
    (inputValue: string) => {
      const cleanedValue = inputValue.replace(/[^\d]/g, '');
      setPhoneNumber(cleanedValue);
      if (!props.onChange) return;

      props.onChange(
        cleanedValue ? `${selectedCountry.dialCode}${cleanedValue}` : ''
      );
    },
    [props.onChange, selectedCountry.dialCode]
  );

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        setSearchQuery('');
        setHighlightedIndex(0);

        return;
      }

      const index = Math.max(
        0,
        COUNTRIES.findIndex((country) => country.code === selectedCountry.code)
      );
      setHighlightedIndex(index);
      window.setTimeout(
        () => virtualizer.scrollToIndex(index, { align: 'center' }),
        0
      );
    },
    [selectedCountry.code, virtualizer]
  );

  useEffect(() => {
    if (!resolveAutoFocus(isOpen)) return;

    const timeoutId = window.setTimeout(
      () => focusAutoFocusTarget(searchInputRef.current),
      0
    );

    return () => window.clearTimeout(timeoutId);
  }, [isOpen]);

  useEffect(() => {
    if (!props.value) {
      setPhoneNumber('');

      return;
    }

    const compact = props.value.replace(/\s/g, '');
    const dialCodeMatch = findCountryByDialCode(compact);
    if (dialCodeMatch) {
      setSelectedCountry(dialCodeMatch);
      setPhoneNumber(compact.slice(dialCodeMatch.dialCode.length));

      return;
    }

    setPhoneNumber(props.value);
  }, [props.value]);

  return {
    isOpen,
    searchQuery,
    selectedCountry,
    phoneNumber,
    filteredCountries,
    virtualizer,
    setScrollElement,
    searchInputRef,
    setSearchQuery,
    handleCountrySelect,
    handlePhoneNumberChange,
    handleOpenChange,
    highlightedIndex,
    handleKeyDown,
    getCountryLabel
  };
}
