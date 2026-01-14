import { useTranslation } from 'react-i18next';

import { BillingHistory } from './billing-history';
import { SubscriptionPlans } from './subscription-plans';
import { Separator } from '@/components/ui/separator';
import { useBilling } from '@/hooks/pages/_app/settings/billing';

export function TabBilling() {
  const { t } = useTranslation();
  const billing = useBilling();

  const subscriptionPlansProps = { billing };
  const billingHistoryProps = { billing };

  return (
    <div className="flex flex-col py-6 px-6 gap-6">
      <div>
        <h3 className="text-lg font-medium text-text-primary mb-4">
          {t('settings.billing.availablePlans')}
        </h3>
        <SubscriptionPlans props={subscriptionPlansProps} />
      </div>
      <Separator />
      <div>
        <h3 className="text-lg font-medium text-text-primary mb-4">
          {t('settings.billing.subscriptionHistory')}
        </h3>
        <BillingHistory props={billingHistoryProps} />
      </div>
    </div>
  );
}
