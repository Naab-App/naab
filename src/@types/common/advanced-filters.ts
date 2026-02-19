type FilterFieldType = 'string' | 'number' | 'boolean' | 'enum' | 'date';

type StringOperator =
  | 'contains'
  | 'notContains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'endsWith'
  | 'isEmpty'
  | 'isNotEmpty';

type NumberOperator =
  | 'equals'
  | 'notEquals'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'isEmpty'
  | 'isNotEmpty';

type BooleanOperator = 'isTrue' | 'isFalse';

type EnumOperator =
  | 'is'
  | 'isNot'
  | 'isAnyOf'
  | 'isNoneOf'
  | 'isEmpty'
  | 'isNotEmpty';

type FilterOperator =
  | StringOperator
  | NumberOperator
  | BooleanOperator
  | EnumOperator;

interface OperatorConfig {
  value: FilterOperator;
  labelKey: string;
  noValue?: boolean;
}

interface FilterFieldOption {
  label: string;
  value: string;
}

interface FilterFieldDefinition {
  id: string;
  label: string;
  type: FilterFieldType;
  icon?: React.ElementType;
  options?: FilterFieldOption[];
}

interface FilterRule {
  id: string;
  type: 'rule';
  field: string;
  operator: FilterOperator;
  value: string | number | boolean | string[];
}

type FilterConnector = 'and' | 'or';

type FilterItem = FilterRule | FilterGroup;

interface FilterGroup {
  id: string;
  type: 'group';
  connector: FilterConnector;
  items: FilterItem[];
}

const STRING_OPERATORS: OperatorConfig[] = [
  { value: 'contains', labelKey: 'common.advancedFilter.operators.contains' },
  {
    value: 'notContains',
    labelKey: 'common.advancedFilter.operators.notContains'
  },
  { value: 'equals', labelKey: 'common.advancedFilter.operators.equals' },
  { value: 'notEquals', labelKey: 'common.advancedFilter.operators.notEquals' },
  {
    value: 'startsWith',
    labelKey: 'common.advancedFilter.operators.startsWith'
  },
  { value: 'endsWith', labelKey: 'common.advancedFilter.operators.endsWith' },
  {
    value: 'isEmpty',
    labelKey: 'common.advancedFilter.operators.isEmpty',
    noValue: true
  },
  {
    value: 'isNotEmpty',
    labelKey: 'common.advancedFilter.operators.isNotEmpty',
    noValue: true
  }
];

const NUMBER_OPERATORS: OperatorConfig[] = [
  { value: 'equals', labelKey: 'common.advancedFilter.operators.equals' },
  { value: 'notEquals', labelKey: 'common.advancedFilter.operators.notEquals' },
  {
    value: 'greaterThan',
    labelKey: 'common.advancedFilter.operators.greaterThan'
  },
  {
    value: 'greaterThanOrEqual',
    labelKey: 'common.advancedFilter.operators.greaterThanOrEqual'
  },
  { value: 'lessThan', labelKey: 'common.advancedFilter.operators.lessThan' },
  {
    value: 'lessThanOrEqual',
    labelKey: 'common.advancedFilter.operators.lessThanOrEqual'
  },
  {
    value: 'isEmpty',
    labelKey: 'common.advancedFilter.operators.isEmpty',
    noValue: true
  },
  {
    value: 'isNotEmpty',
    labelKey: 'common.advancedFilter.operators.isNotEmpty',
    noValue: true
  }
];

const BOOLEAN_OPERATORS: OperatorConfig[] = [
  {
    value: 'isTrue',
    labelKey: 'common.advancedFilter.operators.isTrue',
    noValue: true
  },
  {
    value: 'isFalse',
    labelKey: 'common.advancedFilter.operators.isFalse',
    noValue: true
  }
];

const ENUM_OPERATORS: OperatorConfig[] = [
  { value: 'is', labelKey: 'common.advancedFilter.operators.is' },
  { value: 'isNot', labelKey: 'common.advancedFilter.operators.isNot' },
  { value: 'isAnyOf', labelKey: 'common.advancedFilter.operators.isAnyOf' },
  {
    value: 'isNoneOf',
    labelKey: 'common.advancedFilter.operators.isNoneOf'
  },
  {
    value: 'isEmpty',
    labelKey: 'common.advancedFilter.operators.isEmpty',
    noValue: true
  },
  {
    value: 'isNotEmpty',
    labelKey: 'common.advancedFilter.operators.isNotEmpty',
    noValue: true
  }
];

const DATE_OPERATORS: OperatorConfig[] = [
  { value: 'equals', labelKey: 'common.advancedFilter.operators.equals' },
  { value: 'notEquals', labelKey: 'common.advancedFilter.operators.notEquals' },
  {
    value: 'greaterThan',
    labelKey: 'common.advancedFilter.operators.greaterThan'
  },
  {
    value: 'greaterThanOrEqual',
    labelKey: 'common.advancedFilter.operators.greaterThanOrEqual'
  },
  { value: 'lessThan', labelKey: 'common.advancedFilter.operators.lessThan' },
  {
    value: 'lessThanOrEqual',
    labelKey: 'common.advancedFilter.operators.lessThanOrEqual'
  },
  {
    value: 'isEmpty',
    labelKey: 'common.advancedFilter.operators.isEmpty',
    noValue: true
  },
  {
    value: 'isNotEmpty',
    labelKey: 'common.advancedFilter.operators.isNotEmpty',
    noValue: true
  }
];

const OPERATORS_BY_TYPE: Record<FilterFieldType, OperatorConfig[]> = {
  string: STRING_OPERATORS,
  number: NUMBER_OPERATORS,
  boolean: BOOLEAN_OPERATORS,
  enum: ENUM_OPERATORS,
  date: DATE_OPERATORS
};

const MAX_NESTING_DEPTH = 2;

export {
  BOOLEAN_OPERATORS,
  DATE_OPERATORS,
  ENUM_OPERATORS,
  MAX_NESTING_DEPTH,
  NUMBER_OPERATORS,
  OPERATORS_BY_TYPE,
  STRING_OPERATORS
};

export type {
  BooleanOperator,
  EnumOperator,
  FilterConnector,
  FilterFieldDefinition,
  FilterFieldOption,
  FilterFieldType,
  FilterGroup,
  FilterItem,
  FilterOperator,
  FilterRule,
  NumberOperator,
  OperatorConfig,
  StringOperator
};
