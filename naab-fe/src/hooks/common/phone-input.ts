import * as React from 'react';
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
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCountry, setSelectedCountry] = React.useState<Country>(() => {
    if (defaultCountryCode) {
      const country = COUNTRIES.find((c) => c.code === defaultCountryCode);

      return country ?? getDefaultCountry();
    }

    return getDefaultCountry();
  });
  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [scrollElement, setScrollElement] =
    React.useState<HTMLDivElement | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const getCountryLabel = React.useCallback(
    (country: Country, lng?: string): string =>
      String(t(`countries.${country.code}` as never, { lng })),
    [t]
  );

  const filteredCountries = React.useMemo(() => {
    if (!searchQuery.trim()) {
      return COUNTRIES;
    }

    const query = searchQuery.toLowerCase().trim();

    return COUNTRIES.filter((country) => {
      const localizedName = getCountryLabel(country);
      const englishName = getCountryLabel(country, 'en');
      const arabicName = getCountryLabel(country, 'ar');
      const matchesName = localizedName.toLowerCase().includes(query);
      const matchesEnglishName = englishName.toLowerCase().includes(query);
      const matchesArabicName = arabicName.includes(query);
      const matchesDialCode = country.dialCode.includes(query);
      const matchesCode = country.code.toLowerCase().includes(query);

      return (
        matchesName ||
        matchesEnglishName ||
        matchesArabicName ||
        matchesDialCode ||
        matchesCode
      );
    });
  }, [getCountryLabel, searchQuery]);

  const virtualizer = useVirtualizer({
    count: filteredCountries.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => 44,
    overscan: 5
  });

  const handleCountrySelect = React.useCallback(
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

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = Math.min(prev + 1, filteredCountries.length - 1);
          virtualizer.scrollToIndex(next);

          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = Math.max(prev - 1, 0);
          virtualizer.scrollToIndex(next);

          return next;
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const country = filteredCountries[highlightedIndex];
        if (country) {
          handleCountrySelect(country);
        }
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

  const handlePhoneNumberChange = React.useCallback(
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

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (open) {
        const selectedIndex = COUNTRIES.findIndex(
          (c) => c.code === selectedCountry.code
        );
        const index = selectedIndex >= 0 ? selectedIndex : 0;
        setHighlightedIndex(index);
        setTimeout(() => {
          virtualizer.scrollToIndex(index, { align: 'center' });
        }, 0);
      } else {
        setSearchQuery('');
        setHighlightedIndex(0);
      }
    },
    [selectedCountry.code, virtualizer]
  );

  React.useEffect(() => {
    setHighlightedIndex(0);
  }, []);

  React.useEffect(() => {
    if (!resolveAutoFocus(isOpen)) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      focusAutoFocusTarget(searchInputRef.current);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [isOpen]);

  React.useEffect(() => {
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
