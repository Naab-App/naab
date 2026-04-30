import type { UseQueryOptions } from '@tanstack/react-query';

export type ExpenseCategory = 'stock_purchase' | 'other';

export interface ExpenseItem {
  id: string;
  expenseId: string;
  stockItemId: string;
  stockItemName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  organizationId: string;
  branchId?: string | null;
  branchName?: string;
  category: ExpenseCategory;
  totalAmount: string;
  notes?: string | null;
  items?: ExpenseItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseListResponse {
  data: Expense[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export type ExpenseSortBy = 'category' | 'totalAmount' | 'createdAt';

export interface ExpenseQueryParams {
  page?: number;
  limit?: number;
  category?: ExpenseCategory;
  branchId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  filter?: string;
  sortBy?: ExpenseSortBy;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateExpenseRequest {
  branchId?: string;
  category?: ExpenseCategory;
  totalAmount: number;
  notes?: string;
  items?: Array<{
    stockItemId: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export type ExpenseQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
