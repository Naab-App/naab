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
    <div className="flex flex-col py-4 md:py-6 px-4 md:px-6 gap-4 md:gap-6">
      <div>
        <h3 className="text-base md:text-lg font-medium text-text-primary mb-3 md:mb-4">
          {t('settings.billing.availablePlans')}
        </h3>
        <SubscriptionPlans props={subscriptionPlansProps} />
      </div>
      <Separator />
      <div>
        <h3 className="text-base md:text-lg font-medium text-text-primary mb-3 md:mb-4">
          {t('settings.billing.subscriptionHistory')}
        </h3>
        <BillingHistory props={billingHistoryProps} />
      </div>
    </div>
  );
}
