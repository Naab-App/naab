import {
  type FormEventHandler,
  useCallback,
  useMemo,
  useRef,
  useState
} from 'react';
import { criticalAuthResources } from '@/integrations/i18n/critical-auth-resources';
import type { CredentialResponse } from '@react-oauth/google';
import ReactDOM from 'react-dom/client';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import { scheduleFocusFirstFormError } from '@/utils/common/form-error-focus';
import { hapticTap } from '@/utils/common/haptics';

type Locale = keyof typeof criticalAuthResources;
type GoogleOAuthModule = typeof import('@react-oauth/google');

interface FormValues {
  email: string;
  password: string;
}

type FormErrors = Partial<Record<keyof FormValues | 'root', string>>;

const LANGUAGE_STORAGE_KEY = 'clinic-manager:language';
const USER_PREFERENCES_STORAGE_KEY = 'user-preferences';
const SUPPORTED_LANGUAGES: Locale[] = ['en', 'ar'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isGoogleOAuthEnabled =
  import.meta.env.VITE_ENABLE_GOOGLE_OAUTH === 'true';

let googleOAuthModulePromise: Promise<GoogleOAuthModule> | null = null;

function normalizeLocale(value: unknown): Locale | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.replace(/"/g, '').split('-')[0];

  return normalized === 'en' || normalized === 'ar' ? normalized : null;
}

function readStoredLocale(): Locale {
  try {
    const rawPreferences = window.localStorage.getItem(
      USER_PREFERENCES_STORAGE_KEY
    );
    const preferences = rawPreferences ? JSON.parse(rawPreferences) : null;
    const appearance =
      preferences?.state?.appearance ?? preferences?.appearance;
    const rawLang = appearance?.language;
    if (rawLang === 'system') {
      return normalizeLocale(navigator.language) ?? 'ar';
    }
    const preferredLanguage = normalizeLocale(rawLang);

    if (preferredLanguage) {
      return preferredLanguage;
    }
  } catch {
    void 0;
  }

  try {
    const cached = normalizeLocale(
      window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    );
    if (cached) {
      return cached;
    }
  } catch {
    void 0;
  }

  return normalizeLocale(document.documentElement.lang) ?? 'ar';
}

function persistLocale(locale: Locale): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.body?.setAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');

  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch {
    void 0;
  }
}

function getAuthSearchError(locale: Locale): string | null {
  const searchParams = new URLSearchParams(window.location.search);
  const error = searchParams.get('error');

  if (!error) {
    return null;
  }

  const oauthErrors = criticalAuthResources[locale].errors.oauth;

  return oauthErrors[error as keyof typeof oauthErrors] ?? oauthErrors.default;
}

function validate(values: FormValues, locale: Locale): FormErrors {
  const errors: FormErrors = {};
  const validation = criticalAuthResources[locale].signIn.validation;
  const email = values.email.trim();

  if (!email) {
    errors.email = validation.emailRequired;
  } else if (!emailPattern.test(email)) {
    errors.email = validation.emailInvalid;
  }

  if (!values.password) {
    errors.password = validation.passwordRequired;
  }

  return errors;
}

function buildVerifyOtpUrl(email: string): string {
  const searchParams = new URLSearchParams({
    email,
    type: 'email-verification'
  });

  return `/verify-otp?${searchParams.toString()}`;
}

function redirectAfterSignIn(): void {
  window.location.replace('/');
}

function LanguageToggle(props: {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
}) {
  const nextLocale =
    SUPPORTED_LANGUAGES[
      (SUPPORTED_LANGUAGES.indexOf(props.locale) + 1) %
        SUPPORTED_LANGUAGES.length
    ];

  return (
    <div className="flex gap-x-2 absolute top-3 start-3 z-20">
      <button
        type="button"
        className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-transparent p-0 text-sm font-medium outline-none transition-all duration-100 hover:bg-secondary hover:text-secondary-foreground focus-visible:bg-secondary"
        aria-label={
          criticalAuthResources[props.locale].common.tooltips.changeLanguage
        }
        onClick={() => props.onLocaleChange(nextLocale)}
      >
        {nextLocale.toUpperCase()}
      </button>
    </div>
  );
}

function GuestBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 isolate overflow-hidden">
      <div
        className="absolute inset-x-0 top-0 mx-auto opacity-25"
        style={{
          height: 180,
          transform: 'translateY(-50%) scaleX(2.25)',
          width: 180
        }}
      >
        <div
          className="absolute inset-0 rounded-full bg-primary"
          style={{ filter: 'blur(56px)' }}
        />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(46,106,205,0.08),transparent_34%)]" />
      <div
        className="absolute inset-x-0 inset-y-0 mx-auto opacity-80 mask-[radial-gradient(ellipse_65%_26%_at_50%_-2%,black_10%,transparent_90%)]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgb(203 213 225 / 0.9) 1px, transparent 1px), linear-gradient(to bottom, rgb(203 213 225 / 0.9) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
          width: 1200
        }}
      />
    </div>
  );
}

function FieldMessage(props: { id: string; children?: string }) {
  if (!props.children) {
    return null;
  }

  return (
    <p id={props.id} data-auth-message="" className="text-destructive text-sm">
      {props.children}
    </p>
  );
}

function AuthGoogleButton(props: {
  locale: Locale;
  disabled: boolean;
  onError: (message?: string) => void;
  onStart: () => void;
  onDone: () => void;
}) {
  const [googleModule, setGoogleModule] = useState<GoogleOAuthModule | null>(
    null
  );
  const content = criticalAuthResources[props.locale].signIn.formContent;

  const loadGoogleModule = useCallback(() => {
    if (!isGoogleOAuthEnabled || googleModule) {
      return;
    }

    googleOAuthModulePromise ??= import('@react-oauth/google');
    void googleOAuthModulePromise.then(setGoogleModule).catch(() => {
      props.onError(criticalAuthResources[props.locale].errors.oauth.default);
    });
  }, [googleModule, props]);

  const handleSuccess = useCallback(
    (credentialResponse: CredentialResponse) => {
      if (!credentialResponse.credential) {
        props.onError(criticalAuthResources[props.locale].errors.oauth.default);

        return;
      }

      props.onStart();
      void import('@/entrypoints/guest-auth-actions')
        .then((module) =>
          module.signInWithGoogle(credentialResponse.credential!)
        )
        .then((result) => {
          if (result.signingIn) {
            redirectAfterSignIn();

            return;
          }

          props.onError(
            criticalAuthResources[props.locale].errors.oauth.default
          );
        })
        .catch(() => {
          props.onError(
            criticalAuthResources[props.locale].errors.oauth.default
          );
        })
        .finally(props.onDone);
    },
    [props]
  );

  if (!isGoogleOAuthEnabled) {
    return null;
  }

  const GoogleOAuthProvider = googleModule?.GoogleOAuthProvider;
  const GoogleLogin = googleModule?.GoogleLogin;

  return (
    <>
      <div data-auth-separator="" className="relative h-6">
        <p
          className="absolute start-1/2 whitespace-nowrap bg-background-base px-2 text-xs text-text-tertiary select-none"
          style={{
            transform:
              props.locale === 'ar'
                ? 'translate(50%, -13%)'
                : 'translate(-50%, -13%)'
          }}
        >
          {content.separator}
        </p>
        <div
          className="h-px w-full shrink-0 bg-border"
          style={{ marginBlock: 5 }}
        />
      </div>
      <div className="relative w-full">
        <button
          data-auth-google-shell=""
          type="button"
          disabled={props.disabled}
          className="relative flex h-10 w-full items-center justify-center gap-x-2 overflow-hidden rounded-lg border border-border-default bg-background-base px-4 py-2 text-sm font-medium outline-none transition-all duration-100 hover:bg-background-surface focus-visible:ring-0.4 focus-visible:ring-border-default/50 disabled:opacity-50"
          onPointerEnter={loadGoogleModule}
          onFocus={loadGoogleModule}
          onClick={loadGoogleModule}
        >
          <GoogleIcon className="shrink-0" aria-label={content.googleLogoAlt} />
          <span className="min-w-0 truncate">{content.googleButton}</span>
        </button>
        {GoogleOAuthProvider && GoogleLogin ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-0 [&>div]:h-full [&>div]:w-full">
            <GoogleOAuthProvider
              clientId={import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID}
            >
              <GoogleLogin
                onSuccess={handleSuccess}
                onError={() =>
                  props.onError(
                    criticalAuthResources[props.locale].errors.oauth.default
                  )
                }
                auto_select={false}
                use_fedcm_for_prompt
                use_fedcm_for_button
                theme="outline"
                size="large"
                text="signin_with"
                shape="rectangular"
                logo_alignment="left"
                width="400"
              />
            </GoogleOAuthProvider>
          </div>
        ) : null}
      </div>
    </>
  );
}

function GuestSignInApp() {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [locale, setLocale] = useState<Locale>(() => readStoredLocale());
  const [formValues, setFormValues] = useState<FormValues>({
    email: '',
    password: ''
  });
  const [formErrors, setFormErrors] = useState<FormErrors>(() => {
    const root = getAuthSearchError(readStoredLocale());

    return root ? { root } : {};
  });
  const [isLoading, setIsLoading] = useState(false);
  const content = criticalAuthResources[locale].signIn;
  const direction = locale === 'ar' ? 'rtl' : 'ltr';
  const rootError = formErrors.root;

  const onLocaleChange = useCallback((nextLocale: Locale) => {
    persistLocale(nextLocale);
    setLocale(nextLocale);
  }, []);

  const setFieldValue = useCallback(
    (field: keyof FormValues, value: string) => {
      setFormValues((current) => ({ ...current, [field]: value }));
      setFormErrors((current) => {
        if (!current[field]) {
          return current;
        }

        const next = { ...current };
        delete next[field];

        return next;
      });
    },
    []
  );

  const focusFieldErrors = useCallback((errors: FormErrors) => {
    const fieldNames = (['email', 'password'] as const).filter(
      (fieldName) => !!errors[fieldName]
    );

    if (fieldNames.length === 0) {
      return;
    }

    scheduleFocusFirstFormError(formRef.current, fieldNames);
  }, []);

  const onSubmit = useCallback<FormEventHandler<HTMLFormElement>>(
    (event) => {
      event.preventDefault();

      if (isLoading) {
        return;
      }

      const submittedValues = {
        email: formValues.email.trim(),
        password: formValues.password
      };
      const validationErrors = validate(submittedValues, locale);
      setFormValues(submittedValues);

      if (Object.keys(validationErrors).length > 0) {
        hapticTap('medium');
        setFormErrors(validationErrors);
        focusFieldErrors(validationErrors);

        return;
      }

      setIsLoading(true);
      void import('@/entrypoints/guest-auth-actions')
        .then((module) =>
          module.signInWithPassword({
            email: submittedValues.email,
            password: submittedValues.password
          })
        )
        .then((result) => {
          if (result.signingIn) {
            redirectAfterSignIn();

            return;
          }

          window.location.assign(buildVerifyOtpUrl(submittedValues.email));
        })
        .catch(async (error) => {
          const module = await import('@/entrypoints/guest-auth-actions');
          const code = module.readErrorCode(error);
          const errorMessage =
            (code &&
              criticalAuthResources[locale].errors.codes[
                code as keyof typeof criticalAuthResources.en.errors.codes
              ]) ||
            criticalAuthResources[locale].errors.default;

          hapticTap('medium');
          setFormErrors({ root: errorMessage });
          setIsLoading(false);
        });
    },
    [focusFieldErrors, formValues, isLoading, locale]
  );

  const fieldIds = useMemo(
    () => ({
      emailError: formErrors.email ? 'email-error' : undefined,
      passwordError: formErrors.password ? 'password-error' : undefined
    }),
    [formErrors.email, formErrors.password]
  );

  return (
    <main
      data-auth-shell=""
      dir={direction}
      style={{
        fontFamily:
          "var(--guest-auth-font-family, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif)"
      }}
      className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background-base"
    >
      <LanguageToggle locale={locale} onLocaleChange={onLocaleChange} />
      <GuestBackdrop />
      <div
        data-auth-shell-content=""
        className="relative z-10 flex w-full justify-center"
      >
        <div
          data-auth-page=""
          className="relative flex w-full flex-col gap-y-4 rounded-lg px-4 sm:w-96 sm:gap-y-6 sm:px-0"
        >
          <div data-auth-header="" className="mb-2 text-center">
            <p data-auth-title="" className="text-4xl tracking-tight">
              {content.pageHeader.title}
            </p>
            <p data-auth-subtitle="" className="mt-1 text-xl">
              {content.pageHeader.subtitle}
            </p>
          </div>
          <form
            ref={formRef}
            data-auth-form=""
            className="flex flex-col gap-y-4"
            noValidate
            onSubmit={onSubmit}
          >
            {rootError ? (
              <p
                data-auth-message=""
                className="rounded-lg border border-error/20 bg-error-bg px-3 py-2 text-sm text-error"
              >
                {rootError}
              </p>
            ) : null}
            <div className="flex flex-col gap-y-3">
              <div className="flex flex-col gap-2 overflow-hidden text-start">
                <label
                  data-auth-label=""
                  htmlFor="email"
                  className="flex items-center gap-2 text-sm leading-normal font-medium select-none"
                >
                  {content.formContent.emailLabel}
                </label>
                <div
                  data-auth-input-frame=""
                  className="flex h-10 cursor-text items-center rounded-lg border border-border-default bg-background-base"
                >
                  <input
                    data-auth-input=""
                    id="email"
                    name="email"
                    type="email"
                    placeholder={content.formContent.emailPlaceholder}
                    autoComplete="email"
                    autoFocus={resolveAutoFocus(true)}
                    disabled={isLoading}
                    value={formValues.email}
                    aria-invalid={!!formErrors.email}
                    aria-describedby={fieldIds.emailError}
                    className="w-full bg-transparent px-3 text-ellipsis text-text-primary outline-none placeholder:text-text-tertiary disabled:cursor-not-allowed"
                    onChange={(event) =>
                      setFieldValue('email', event.target.value)
                    }
                  />
                </div>
                <FieldMessage id="email-error">{formErrors.email}</FieldMessage>
              </div>
              <div className="flex flex-col gap-2 overflow-hidden text-start">
                <label
                  data-auth-label=""
                  htmlFor="password"
                  className="flex items-center gap-2 text-sm leading-normal font-medium select-none"
                >
                  {content.formContent.passwordLabel}
                </label>
                <div
                  data-auth-input-frame=""
                  className="flex h-10 cursor-text items-center rounded-lg border border-border-default bg-background-base"
                >
                  <input
                    data-auth-input=""
                    id="password"
                    name="password"
                    type="password"
                    placeholder={content.formContent.passwordPlaceholder}
                    autoComplete="current-password"
                    disabled={isLoading}
                    value={formValues.password}
                    aria-invalid={!!formErrors.password}
                    aria-describedby={fieldIds.passwordError}
                    className="min-w-0 flex-1 bg-transparent px-3 text-ellipsis text-text-primary outline-none placeholder:text-text-tertiary disabled:cursor-not-allowed"
                    onChange={(event) =>
                      setFieldValue('password', event.target.value)
                    }
                  />
                </div>
                <FieldMessage id="password-error">
                  {formErrors.password}
                </FieldMessage>
              </div>
              <a
                data-auth-link=""
                href="/forgot-password"
                className="relative -mt-1 flex h-auto w-fit cursor-pointer items-center justify-start gap-x-1 self-start overflow-hidden rounded-lg border border-transparent p-0 text-sm text-primary underline-offset-2 outline-none transition-opacity duration-150 hover:underline focus-visible:underline"
              >
                {content.formContent.forgotPassword}
              </a>
            </div>
            <button
              data-auth-submit=""
              type="submit"
              disabled={isLoading}
              className="relative flex h-10 w-full items-center justify-center gap-x-2 overflow-hidden rounded-lg border border-transparent bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-none transition-all duration-100 hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="min-w-0 truncate">
                {content.formContent.submitButton}
              </span>
            </button>
            <AuthGoogleButton
              locale={locale}
              disabled={isLoading}
              onStart={() => setIsLoading(true)}
              onDone={() => setIsLoading(false)}
              onError={(message) => {
                setFormErrors({
                  root:
                    message ??
                    criticalAuthResources[locale].errors.oauth.default
                });
                setIsLoading(false);
              }}
            />
          </form>
          <div data-auth-footer="" className="flex flex-col gap-y-8">
            <p className="text-center text-sm text-text-tertiary">
              {content.formFooter.accountPrompt}&nbsp;
              <a
                href="/sign-up"
                className="inline font-semibold text-text-primary underline-offset-2 transition-colors hover:underline focus-visible:underline focus-visible:outline-none"
              >
                {content.formFooter.actionLink}
              </a>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export function mountGuestSignIn() {
  const rootElement = document.getElementById('app');
  if (!rootElement) {
    return;
  }

  if (window.location.pathname === '/') {
    window.history.replaceState(window.history.state, '', '/sign-in');
  }

  ReactDOM.createRoot(rootElement).render(<GuestSignInApp />);
}
