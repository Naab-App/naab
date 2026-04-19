interface CreatableComboboxProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  size?: 'sm' | 'default';
  className?: string;
  onSearchQueryChange?: (query: string) => void;
  searchDebounceMs?: number;
  disableClientFiltering?: boolean;
}
