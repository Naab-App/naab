import { Form } from '@/components/common/form-wrapper';
import { StockFormDetails } from '@/components/pages/_app/stock/stock-form/stock-form-details';
import { StockFormHeader } from '@/components/pages/_app/stock/stock-form/stock-form-header';
import { StockFormSidebar } from '@/components/pages/_app/stock/stock-form/stock-form-sidebar';
import {
  type StockFormPageOptions,
  useStockFormPage
} from '@/hooks/pages/_app/stock/stock-form';

const STOCK_FORM_ID = 'stock-form';

export function StockFormPage(props: StockFormPageOptions) {
  const stockFormPage = useStockFormPage(props);

  return (
    <div className="flex h-full flex-col bg-background-base">
      <StockFormHeader
        formId={STOCK_FORM_ID}
        pageTitle={stockFormPage.pageTitle}
        submitLabel={stockFormPage.submitLabel}
        isLoading={stockFormPage.isLoading}
        hasChanges={stockFormPage.hasChanges}
        BackIcon={stockFormPage.BackIcon}
        onNavigateBack={stockFormPage.handleNavigateBack}
        onSubmit={stockFormPage.handleSubmit}
      />
      <div className="flex-1 overflow-auto">
        <Form
          id={STOCK_FORM_ID}
          form={stockFormPage.form}
          onSubmit={stockFormPage.handleSubmit}
        >
          <div className="mx-auto max-w-6xl p-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
              <div className="flex flex-col gap-6">
                <StockFormDetails form={stockFormPage.form} />
              </div>
              <StockFormSidebar
                form={stockFormPage.form}
                imageUpload={stockFormPage.imageUpload}
                branches={stockFormPage.branches}
              />
            </div>
          </div>
        </Form>
      </div>
    </div>
  );
}
