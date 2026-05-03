import { describe, expect, test } from 'bun:test';
import { resolveClientFilteredData } from '@/hooks/common/data-table';
import {
  BILLING_HISTORY_SEARCH_FIELDS,
  type SubscriptionInfo
} from '@/hooks/pages/_app/settings/billing-history-table';

const billingRows: SubscriptionInfo[] = [
  {
    id: 'starter-subscription',
    plan: 'starter',
    periodEnd: '2026-05-03T00:00:00.000Z',
    status: 'active'
  },
  {
    id: 'enterprise-subscription',
    plan: 'enterprise',
    periodEnd: '2026-06-03T00:00:00.000Z',
    status: 'canceled'
  }
];

describe('billing history table search', () => {
  test('filters subscriptions by searchable billing fields', () => {
    const result = resolveClientFilteredData({
      data: billingRows,
      tabFilter: 'all',
      skipClientTabFilter: false,
      searchFields: BILLING_HISTORY_SEARCH_FIELDS,
      searchQuery: 'enterprise',
      skipClientSearch: false
    });

    expect(result.map((row) => row.id)).toEqual(['enterprise-subscription']);
  });
});
