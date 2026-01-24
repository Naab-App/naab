export interface FilterDropdownOption {
  label: string;
  value: string;
}

export interface FilterDropdownConfig {
  type: 'dropdown';
  field: string;
  label: string;
  options: FilterDropdownOption[];
}

export interface FilterDateRangeConfig {
  type: 'dateRange';
  field: string;
  label: string;
}

export type FilterConfig = FilterDropdownConfig | FilterDateRangeConfig;

export interface DataTableFiltersConfig {
  searchFields: string[];
  searchPlaceholder?: string;
  filters?: FilterConfig[];
}

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

export interface ActiveFilters {
  search: string;
  dropdowns: Record<string, string>;
  dateRanges: Record<string, DateRange>;
}
