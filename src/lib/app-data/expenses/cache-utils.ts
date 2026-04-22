import type { QueryClient } from '@/lib/react-query-compat';
import { invalidateSalesRelatedStats } from '../dashboard/cache-utils';
import { dashboardKeys } from '../dashboard/keys';
import type { CashFlowResponse } from '../dashboard/types';
import { keys } from './keys';
import type {
  CreateExpenseRequest,
  Expense,
  ExpenseListResponse
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export interface ExpenseOptimisticContext {
  previousLists: [readonly unknown[], ExpenseListResponse | undefined][];
  previousDetail: Expense | undefined;
  previousCashFlowWeekly: CashFlowResponse | undefined;
  previousCashFlowMonthly: CashFlowResponse | undefined;
  tempId?: string;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function updateCashFlowWithExpense(
  cashFlow: CashFlowResponse | undefined,
  expenseAmount: number
): CashFlowResponse | undefined {
  if (!cashFlow || cashFlow.data.length === 0) return cashFlow;

  const today = getTodayDateString();

  const periodIndex = cashFlow.data.findIndex(
    (item) => item.periodStart <= today && today <= item.periodEnd
  );

  if (periodIndex >= 0) {
    const updatedData = [...cashFlow.data];
    const existing = updatedData[periodIndex];
    if (existing) {
      updatedData[periodIndex] = {
        ...existing,
        expense: existing.expense + expenseAmount
      };
    }

    return {
      ...cashFlow,
      data: updatedData,
      totalExpense: (cashFlow.totalExpense ?? 0) + expenseAmount
    };
  }

  const lastPeriod = cashFlow.data[cashFlow.data.length - 1];
  if (lastPeriod) {
    const updatedData = [...cashFlow.data];
    updatedData[updatedData.length - 1] = {
      ...lastPeriod,
      expense: lastPeriod.expense + expenseAmount
    };

    return {
      ...cashFlow,
      data: updatedData,
      totalExpense: (cashFlow.totalExpense ?? 0) + expenseAmount
    };
  }

  return cashFlow;
}

export async function onMutateCreateExpense(
  queryClient: QueryClient,
  newExpense: CreateExpenseRequest
): Promise<ExpenseOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
  await queryClient.cancelQueries({ queryKey: dashboardKeys.all });

  const listQueries = queryClient.getQueriesData<ExpenseListResponse>({
    queryKey: keys.lists()
  });
  const previousLists = listQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], ExpenseListResponse | undefined]
  );

  const optimisticExpense: Expense = {
    id: crypto.randomUUID(),
    organizationId: '',
    branchId: newExpense.branchId ?? null,
    category: newExpense.category ?? 'other',
    totalAmount: String(newExpense.totalAmount),
    notes: newExpense.notes ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  queryClient.setQueriesData<ExpenseListResponse>(
    { queryKey: keys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: [optimisticExpense, ...old.data],
        meta: { ...old.meta, total: old.meta.total + 1 }
      };
    }
  );

  const previousCashFlowWeekly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly')
  );
  const previousCashFlowMonthly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly')
  );

  const amount = newExpense.totalAmount;
  queryClient.setQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly'),
    (old) => updateCashFlowWithExpense(old, amount)
  );
  queryClient.setQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly'),
    (old) => updateCashFlowWithExpense(old, amount)
  );

  return {
    previousLists,
    previousDetail: undefined,
    previousCashFlowWeekly,
    previousCashFlowMonthly,
    tempId: optimisticExpense.id
  };
}

export function setCreatedExpenseIdFromResponse(
  queryClient: QueryClient,
  tempId: string,
  data: Expense
): void {
  queryClient.setQueryData<Expense>(keys.detail(data.id), data);
  queryClient.setQueriesData<ExpenseListResponse>(
    { queryKey: keys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((expense) =>
          expense.id === tempId ? data : expense
        )
      };
    }
  );
}

export async function onMutateDeleteExpense(
  queryClient: QueryClient,
  expenseId: string
): Promise<ExpenseOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.lists(), exact: false });
  await queryClient.cancelQueries({ queryKey: keys.detail(expenseId) });
  await queryClient.cancelQueries({ queryKey: dashboardKeys.all });

  const previousDetail = queryClient.getQueryData<Expense>(
    keys.detail(expenseId)
  );

  const listQueries = queryClient.getQueriesData<ExpenseListResponse>({
    queryKey: keys.lists()
  });
  const previousLists = listQueries.map(
    ([key, data]) =>
      [key, data] as [readonly unknown[], ExpenseListResponse | undefined]
  );

  let deletedAmount = 0;
  if (previousDetail) {
    deletedAmount = parseNumeric(previousDetail.totalAmount);
  } else {
    for (const [, listData] of listQueries) {
      const item = listData?.data.find((e) => e.id === expenseId);
      if (item) {
        deletedAmount = parseNumeric(item.totalAmount);
        break;
      }
    }
  }

  queryClient.setQueriesData<ExpenseListResponse>(
    { queryKey: keys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.filter((expense) => expense.id !== expenseId),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      };
    }
  );
  queryClient.removeQueries({ queryKey: keys.detail(expenseId) });

  const previousCashFlowWeekly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('weekly')
  );
  const previousCashFlowMonthly = queryClient.getQueryData<CashFlowResponse>(
    dashboardKeys.cashFlow('monthly')
  );

  if (deletedAmount > 0) {
    queryClient.setQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('weekly'),
      (old) => updateCashFlowWithExpense(old, -deletedAmount)
    );
    queryClient.setQueryData<CashFlowResponse>(
      dashboardKeys.cashFlow('monthly'),
      (old) => updateCashFlowWithExpense(old, -deletedAmount)
    );
  }

  return {
    previousLists,
    previousDetail,
    previousCashFlowWeekly,
    previousCashFlowMonthly
  };
}

export function onErrorExpense(
  queryClient: QueryClient,
  context: ExpenseOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [key, data] of context.previousLists) {
    queryClient.setQueryData(key, data);
  }

  if (context.previousDetail) {
    queryClient.setQueryData(
      keys.detail(context.previousDetail.id),
      context.previousDetail
    );
  }

  if (context.previousCashFlowWeekly !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.cashFlow('weekly'),
      context.previousCashFlowWeekly
    );
  }
  if (context.previousCashFlowMonthly !== undefined) {
    queryClient.setQueryData(
      dashboardKeys.cashFlow('monthly'),
      context.previousCashFlowMonthly
    );
  }
}

export function onSettledExpenses(
  queryClient: QueryClient,
  expenseId?: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
  if (expenseId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(expenseId) });
  }
  invalidateSalesRelatedStats(queryClient);
}
