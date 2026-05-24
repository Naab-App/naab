import { Fragment } from 'react';
import { Form } from '@/components/common/form-wrapper';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useTabAppearance } from '@/hooks/pages/_app/settings/tab-appearance/tab-appearance';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';
import { cn } from '@/utils/common/cn';

interface TabAppearanceProps {
  settings: SettingsHook;
}

export function TabAppearance(props: TabAppearanceProps) {
  const tabAppearance = useTabAppearance(props);

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <Form
          form={tabAppearance.settings.form}
          onSubmit={tabAppearance.settings.submitAppearanceForm}
          className="flex h-full min-h-0 flex-col"
        >
          <div
            className={cn(
              'min-h-0 flex-1 overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_[data-slot=tabs-trigger]]:focus-visible:ring-0 [&_[data-slot=tabs-trigger]]:focus-visible:ring-offset-0',
              'ps-[1.375rem] pe-4 md:ps-4 md:pe-[1.375rem]'
            )}
          >
            <div className="flex min-w-[42rem] shrink-0 flex-col">
              {tabAppearance.appearanceSections.map((section, index) => (
                <Fragment key={section.key}>
                  {index > 0 && <Separator />}
                  {section.content}
                </Fragment>
              ))}
            </div>
          </div>
          <div className="shrink-0 w-full border-t border-border-default bg-background-base py-3 overflow-hidden transition-[background-color] duration-300">
            <div
              className={cn(
                'flex flex-row flex-wrap items-center justify-end gap-3',
                'ps-[1.375rem] pe-4 md:ps-4 md:pe-[1.375rem]'
              )}
            >
              {tabAppearance.settings.isDirty && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lgTall"
                  className="w-auto max-w-full"
                  onClick={tabAppearance.settings.handleCancel}
                  disabled={tabAppearance.settings.isSaving}
                >
                  {tabAppearance.t('settings.cancel')}
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                size="lgTall"
                className="w-auto max-w-full"
                disabled={!tabAppearance.settings.isDirty}
                loading={tabAppearance.settings.isSaving}
              >
                {tabAppearance.t('settings.saveChanges')}
              </Button>
            </div>
          </div>
        </Form>
      </div>
      {tabAppearance.settings.unsavedChangesDialog}
    </>
  );
}
