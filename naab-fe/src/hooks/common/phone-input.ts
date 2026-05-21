import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { findCountryByDialCode } from '@/schemas/common/phone';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import {
  COUNTRIES,
  type Country,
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

export function usePhoneInput(props: PhoneInputPropsHook = {}) {
  const { defaultCountryCode, value, onChange } = props;

  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(
    () =>
      COUNTRIES.find((c) => c.code === defaultCountryCode) ??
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
        getCountryLabel(country, 'ar').includes(query) ||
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
      if (onChange && phoneNumber) {
        onChange(`${country.dialCode}${phoneNumber}`);
      }
    },
    [onChange, phoneNumber]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        setHighlightedIndex((prev) => {
          const next = Math.min(
            Math.max(prev + delta, 0),
            filteredCountries.length - 1
          );
          virtualizer.scrollToIndex(next);

          return next;
        });

        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        const country = filteredCountries[highlightedIndex];
        if (country) handleCountrySelect(country);
      }
    },
    [
      isOpen,
      filteredCountries,
      highlightedIndex,
      handleCountrySelect,
      virtualizer
    ]
  );

  const handlePhoneNumberChange = useCallback(
    (inputValue: string) => {
      const cleanedValue = inputValue.replace(/[^\d]/g, '');
      setPhoneNumber(cleanedValue);
      if (onChange) {
        onChange(
          cleanedValue ? `${selectedCountry.dialCode}${cleanedValue}` : ''
        );
      }
    },
    [onChange, selectedCountry.dialCode]
  );

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (open) {
        const index = Math.max(
          0,
          COUNTRIES.findIndex((c) => c.code === selectedCountry.code)
        );
        setHighlightedIndex(index);
        setTimeout(
          () => virtualizer.scrollToIndex(index, { align: 'center' }),
          0
        );
      } else {
        setSearchQuery('');
        setHighlightedIndex(0);
      }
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
    if (!value) {
      setPhoneNumber('');

      return;
    }
    const compact = value.replace(/\s/g, '');
    const dialCodeMatch = findCountryByDialCode(compact);
    if (dialCodeMatch) {
      setSelectedCountry(dialCodeMatch);
      setPhoneNumber(compact.slice(dialCodeMatch.dialCode.length));

      return;
    }
    setPhoneNumber(value);
  }, [value]);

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
