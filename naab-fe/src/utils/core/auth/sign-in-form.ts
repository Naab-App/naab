import {
  clearSignInFormDraft,
  readSignInFormDraft,
  setSignInSubmitInProgress
} from '@/lib/convex/auth-session';
import type { SignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import type { AnyRouter } from '@tanstack/react-router';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-in';
import { normalizePathname } from '@/utils/core/pathname';

export function clearSignInSubmitInProgressIfLeftSignIn(
  router: AnyRouter
): void {
  if (normalizePathname(router.state.location.pathname) !== '/sign-in') {
    setSignInSubmitInProgress(false);
    clearSignInFormDraft();
  }
}

export function readInitialSignInFormValues(): SignInFormSchema {
  const draft = readSignInFormDraft();
  if (draft) {
    return { email: draft.email, password: draft.password };
  }

  return FORM_DEFAULT_VALUES;
}
