import { useTranslation } from 'react-i18next';
import { NaabTypographyLogo } from '@/assets/common/naab-typography-logo';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { Form } from '@/components/common/form-wrapper';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { WaitlistFormSchema } from '@/schemas/pages/waitlist/waitlist';
import type { WaitlistHook } from '@/hooks/pages/waitlist/waitlist';
import { WaitlistScreenMock } from '@/components/pages/waitlist/waitlist-screen-mock';
import { cn } from '@/utils/common/cn';

export interface WaitlistSplitLayoutProps {
  waitlist: WaitlistHook;
}

export function WaitlistSplitLayout(props: WaitlistSplitLayoutProps) {
  const { t } = useTranslation();
  const { form, onSubmit } = props.waitlist;
  const isSubmitting = form.formState.isSubmitting;

  return (
    <div className="relative grid min-h-dvh w-full grid-cols-1 bg-background-base xl:grid-cols-2 xl:items-stretch">
      <QuickActions />
      <section className="relative z-10 flex flex-col justify-center px-6 py-12 sm:px-10 md:px-12 lg:px-16 xl:px-20">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-start gap-3">
              <div className="min-w-0 p-0.5">
                <NaabTypographyLogo
                  size={96}
                  containerClassName="min-w-0"
                  className="text-primary"
                />
              </div>
              <Badge
                variant="default"
                size="default"
                className="shrink-0 rounded-full border-0 bg-primary-light px-3 py-1 text-xs font-medium text-primary shadow-none"
              >
                {t('waitlist.comingSoon')}
              </Badge>
            </div>
            <header className="flex flex-col gap-2 text-start">
              <h1 className="text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
                {t('waitlist.title')}
              </h1>
              <p className="text-base leading-relaxed text-text-secondary md:hidden">
                {t('waitlist.descriptionShort')}
              </p>
              <p className="hidden text-base leading-relaxed text-text-secondary md:block">
                {t('waitlist.description')}
              </p>
            </header>
          </div>
          <Form<WaitlistFormSchema>
            form={form}
            onSubmit={onSubmit}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 sm:gap-3">
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem className="gap-1.5 overflow-visible">
                      <FormLabel>{t('waitlist.firstNameLabel')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          id="waitlist-first-name"
                          type="text"
                          autoComplete="given-name"
                          size="xl"
                          placeholder={t('waitlist.firstNamePlaceholder')}
                          disabled={isSubmitting}
                          className="transition-none"
                        />
                      </FormControl>
                      <div className="min-h-4">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem className="gap-1.5 overflow-visible">
                      <FormLabel>{t('waitlist.lastNameLabel')}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          id="waitlist-last-name"
                          type="text"
                          autoComplete="family-name"
                          size="xl"
                          placeholder={t('waitlist.lastNamePlaceholder')}
                          disabled={isSubmitting}
                          className="transition-none"
                        />
                      </FormControl>
                      <div className="min-h-4">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="gap-1.5 overflow-visible">
                    <FormLabel required>{t('waitlist.emailLabel')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        id="waitlist-email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        size="xl"
                        placeholder={t('waitlist.emailPlaceholder')}
                        disabled={isSubmitting}
                        className="transition-none"
                      />
                    </FormControl>
                    <div className="min-h-4">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              weight="medium"
              size="2xl"
              layout="full"
              className={cn('mt-0.5')}
              disabled={isSubmitting}
              loading={isSubmitting}
            >
              {t('waitlist.submit')}
            </Button>
          </Form>
        </div>
      </section>
      <section className="relative z-0 hidden min-h-0 flex-col overflow-hidden border-t border-border-subtle bg-background-surface xl:flex xl:max-h-dvh xl:min-h-dvh xl:flex-col xl:border-t-0 xl:border-s xl:pe-0">
        <WaitlistScreenMock className="min-h-0 flex-1" />
      </section>
    </div>
  );
}
