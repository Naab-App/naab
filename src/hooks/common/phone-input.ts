import * as React from 'react';

import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';

import {
  COUNTRIES,
  type Country,
  getDefaultCountry
} from '@/constants/common/countries';

interface UsePhoneInputOptions {
  defaultCountryCode?: string;
  value?: string;
  onChange?: (value: string) => void;
}

export function usePhoneInput(options: UsePhoneInputOptions = {}) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCountry, setSelectedCountry] = React.useState<Country>(() => {
    if (options.defaultCountryCode) {
      const country = COUNTRIES.find(
        (c) => c.code === options.defaultCountryCode
      );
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
  }, [getCountryLabel, i18n.language, searchQuery]);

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

      if (options.onChange && phoneNumber) {
        options.onChange(`${country.dialCode}${phoneNumber}`);
      }
    },
    [options.onChange, phoneNumber]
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
    (value: string) => {
      const cleanedValue = value.replace(/[^\d]/g, '');
      setPhoneNumber(cleanedValue);

      if (options.onChange) {
        options.onChange(`${selectedCountry.dialCode}${cleanedValue}`);
      }
    },
    [options.onChange, selectedCountry.dialCode]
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
  }, [searchQuery]);

  React.useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (options.value) {
      const dialCodeMatch = COUNTRIES.find((c) =>
        options.value?.startsWith(c.dialCode)
      );
      if (dialCodeMatch) {
        setSelectedCountry(dialCodeMatch);
        setPhoneNumber(options.value.slice(dialCodeMatch.dialCode.length));
      } else {
        setPhoneNumber(options.value);
      }
    }
  }, [options.value]);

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
