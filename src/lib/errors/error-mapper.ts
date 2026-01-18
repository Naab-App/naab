import type { TFunction } from 'i18next';

import {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_TO_I18N_KEY,
  HTTP_STATUS_TO_ERROR_CODE
} from './constants';

type HttpStatusCode = 400 | 401 | 403 | 404 | 409 | 410 | 413 | 422 | 429 | 500;

interface EndpointErrorConfig {
  [statusCode: number]: string;
}

const STATUS_DEFAULTS: Record<HttpStatusCode, string> = {
  400: 'apiErrors.default.badRequest',
  401: 'apiErrors.default.unauthorized',
  403: 'apiErrors.default.forbidden',
  404: 'apiErrors.default.notFound',
  409: 'apiErrors.default.conflict',
  410: 'apiErrors.default.gone',
  413: 'apiErrors.default.payloadTooLarge',
  422: 'apiErrors.default.unprocessableEntity',
  429: 'apiErrors.default.tooManyRequests',
  500: 'apiErrors.default.serverError'
};

const ENDPOINT_ERROR_MAP: Record<string, EndpointErrorConfig> = {
  '/api/auth/sign-in/email': {
    400: 'apiErrors.auth.signIn.badRequest',
    401: 'apiErrors.auth.signIn.invalidCredentials',
    429: 'apiErrors.auth.signIn.tooManyAttempts'
  },
  '/api/auth/sign-in/social': {
    400: 'apiErrors.auth.socialSignIn.badRequest',
    401: 'apiErrors.auth.socialSignIn.failed'
  },
  '/api/auth/sign-up/email': {
    400: 'apiErrors.auth.signUp.badRequest',
    409: 'apiErrors.auth.signUp.emailExists'
  },
  '/api/auth/verify-email': {
    400: 'apiErrors.auth.verifyEmail.invalidToken',
    404: 'apiErrors.auth.verifyEmail.tokenNotFound'
  },
  '/api/auth/send-verification-email': {
    400: 'apiErrors.auth.sendVerification.badRequest',
    429: 'apiErrors.auth.sendVerification.tooManyAttempts'
  },
  '/api/auth/change-email': {
    400: 'apiErrors.auth.changeEmail.badRequest',
    401: 'apiErrors.auth.changeEmail.unauthorized',
    409: 'apiErrors.auth.changeEmail.emailExists'
  },
  '/api/auth/change-password': {
    400: 'apiErrors.auth.changePassword.badRequest',
    401: 'apiErrors.auth.changePassword.invalidCurrentPassword'
  },
  '/api/auth/request-password-reset': {
    400: 'apiErrors.auth.requestPasswordReset.badRequest',
    404: 'apiErrors.auth.requestPasswordReset.userNotFound',
    429: 'apiErrors.auth.requestPasswordReset.tooManyAttempts'
  },
  '/api/auth/reset-password': {
    400: 'apiErrors.auth.resetPassword.invalidToken',
    404: 'apiErrors.auth.resetPassword.tokenNotFound'
  },
  '/api/auth/email-otp/send-verification-otp': {
    400: 'apiErrors.auth.otp.badRequest',
    429: 'apiErrors.auth.otp.tooManyAttempts'
  },
  '/api/auth/email-otp/check-verification-otp': {
    400: 'apiErrors.auth.otp.invalidCode',
    404: 'apiErrors.auth.otp.codeExpired'
  },
  '/api/auth/email-otp/verify-email': {
    400: 'apiErrors.auth.otp.invalidCode',
    404: 'apiErrors.auth.otp.codeExpired'
  },
  '/api/auth/organization/create': {
    400: 'apiErrors.organization.create.badRequest',
    403: 'apiErrors.organization.create.limitReached',
    409: 'apiErrors.organization.create.nameExists'
  },
  '/api/auth/organization/update': {
    400: 'apiErrors.organization.update.badRequest',
    403: 'apiErrors.organization.update.noPermission',
    404: 'apiErrors.organization.update.notFound'
  },
  '/api/auth/organization/delete': {
    403: 'apiErrors.organization.delete.noPermission',
    404: 'apiErrors.organization.delete.notFound'
  },
  '/api/auth/organization/set-active': {
    400: 'apiErrors.organization.setActive.badRequest',
    403: 'apiErrors.organization.setActive.notMember',
    404: 'apiErrors.organization.setActive.notFound'
  },
  '/api/auth/organization/invite-member': {
    400: 'apiErrors.organization.invite.badRequest',
    403: 'apiErrors.organization.invite.noPermission',
    409: 'apiErrors.organization.invite.alreadyMember'
  },
  '/api/auth/organization/cancel-invitation': {
    403: 'apiErrors.organization.cancelInvite.noPermission',
    404: 'apiErrors.organization.cancelInvite.notFound'
  },
  '/api/auth/organization/accept-invitation': {
    400: 'apiErrors.organization.acceptInvite.badRequest',
    404: 'apiErrors.organization.acceptInvite.notFound',
    410: 'apiErrors.organization.acceptInvite.expired'
  },
  '/api/auth/organization/reject-invitation': {
    404: 'apiErrors.organization.rejectInvite.notFound',
    410: 'apiErrors.organization.rejectInvite.expired'
  },
  '/api/auth/organization/remove-member': {
    403: 'apiErrors.organization.removeMember.noPermission',
    404: 'apiErrors.organization.removeMember.notFound'
  },
  '/api/auth/organization/update-member-role': {
    400: 'apiErrors.organization.updateRole.badRequest',
    403: 'apiErrors.organization.updateRole.noPermission',
    404: 'apiErrors.organization.updateRole.notFound'
  },
  '/api/auth/organization/leave': {
    403: 'apiErrors.organization.leave.isOwner',
    404: 'apiErrors.organization.leave.notMember'
  },
  '/api/auth/subscription/upgrade': {
    400: 'apiErrors.subscription.upgrade.badRequest',
    403: 'apiErrors.subscription.upgrade.noPermission'
  },
  '/api/auth/subscription/cancel': {
    403: 'apiErrors.subscription.cancel.noPermission',
    404: 'apiErrors.subscription.cancel.notFound'
  },
  '/api/auth/subscription/restore': {
    403: 'apiErrors.subscription.restore.noPermission',
    404: 'apiErrors.subscription.restore.notFound'
  },
  '/api/auth/subscription/billing-portal': {
    403: 'apiErrors.subscription.portal.noPermission',
    404: 'apiErrors.subscription.portal.notFound'
  },
  '/api/v1/account-deletion/initiate': {
    400: 'apiErrors.accountDeletion.initiate.badRequest',
    403: 'apiErrors.accountDeletion.initiate.pendingTransfer',
    409: 'apiErrors.accountDeletion.initiate.alreadyPending'
  },
  '/api/v1/account-deletion/cancel': {
    404: 'apiErrors.accountDeletion.cancel.notFound'
  },
  '/api/v1/account-deletion/accept-ownership-transfer': {
    400: 'apiErrors.accountDeletion.acceptTransfer.badRequest',
    404: 'apiErrors.accountDeletion.acceptTransfer.notFound',
    410: 'apiErrors.accountDeletion.acceptTransfer.expired'
  },
  '/api/v1/branches': {
    400: 'apiErrors.branches.create.badRequest',
    403: 'apiErrors.branches.create.limitReached',
    409: 'apiErrors.branches.create.nameExists'
  },
  '/api/v1/branches/{id}': {
    400: 'apiErrors.branches.update.badRequest',
    403: 'apiErrors.branches.update.noPermission',
    404: 'apiErrors.branches.notFound'
  },
  '/api/v1/patients': {
    400: 'apiErrors.patients.create.badRequest',
    403: 'apiErrors.patients.create.limitReached',
    409: 'apiErrors.patients.create.phoneExists'
  },
  '/api/v1/patients/{id}': {
    400: 'apiErrors.patients.update.badRequest',
    403: 'apiErrors.patients.update.noPermission',
    404: 'apiErrors.patients.notFound',
    409: 'apiErrors.patients.update.phoneExists'
  },
  '/api/v1/dentists': {
    400: 'apiErrors.dentists.create.badRequest',
    403: 'apiErrors.dentists.create.limitReached'
  },
  '/api/v1/dentists/{id}': {
    400: 'apiErrors.dentists.update.badRequest',
    403: 'apiErrors.dentists.update.noPermission',
    404: 'apiErrors.dentists.notFound'
  },
  '/api/v1/appointments': {
    400: 'apiErrors.appointments.create.badRequest',
    403: 'apiErrors.appointments.create.limitReached',
    409: 'apiErrors.appointments.create.timeConflict'
  },
  '/api/v1/appointments/{id}': {
    400: 'apiErrors.appointments.update.badRequest',
    403: 'apiErrors.appointments.update.noPermission',
    404: 'apiErrors.appointments.notFound',
    409: 'apiErrors.appointments.update.timeConflict'
  },
  '/api/v1/treatment-plans': {
    400: 'apiErrors.treatmentPlans.create.badRequest',
    403: 'apiErrors.treatmentPlans.create.noPermission'
  },
  '/api/v1/treatment-plans/{id}': {
    400: 'apiErrors.treatmentPlans.update.badRequest',
    403: 'apiErrors.treatmentPlans.update.noPermission',
    404: 'apiErrors.treatmentPlans.notFound'
  },
  '/api/v1/treatment-plans/{id}/procedures': {
    400: 'apiErrors.procedures.create.badRequest',
    404: 'apiErrors.procedures.create.planNotFound'
  },
  '/api/v1/treatment-plans/{id}/procedures/{id}': {
    400: 'apiErrors.procedures.update.badRequest',
    404: 'apiErrors.procedures.notFound'
  },
  '/api/v1/invoices': {
    400: 'apiErrors.invoices.create.badRequest',
    403: 'apiErrors.invoices.create.noPermission'
  },
  '/api/v1/invoices/{id}': {
    400: 'apiErrors.invoices.update.badRequest',
    403: 'apiErrors.invoices.update.noPermission',
    404: 'apiErrors.invoices.notFound'
  },
  '/api/v1/invoices/{id}/issue': {
    400: 'apiErrors.invoices.issue.badRequest',
    403: 'apiErrors.invoices.issue.noPermission',
    404: 'apiErrors.invoices.notFound'
  },
  '/api/v1/invoices/{id}/cancel': {
    403: 'apiErrors.invoices.cancel.noPermission',
    404: 'apiErrors.invoices.notFound'
  },
  '/api/v1/invoices/{id}/payments': {
    400: 'apiErrors.payments.create.badRequest',
    404: 'apiErrors.payments.create.invoiceNotFound'
  },
  '/api/v1/invoices/{id}/payments/{id}': {
    403: 'apiErrors.payments.refund.noPermission',
    404: 'apiErrors.payments.notFound'
  },
  '/api/v1/subscription': {
    401: 'apiErrors.subscription.status.unauthorized',
    404: 'apiErrors.subscription.status.notFound'
  },
  '/api/v1/subscription/usage': {
    401: 'apiErrors.subscription.usage.unauthorized'
  },
  '/api/v1/uploads/presigned-url': {
    400: 'apiErrors.uploads.presignedUrl.badRequest',
    403: 'apiErrors.uploads.presignedUrl.noPermission'
  },
  '/api/v1/uploads/image': {
    400: 'apiErrors.uploads.image.badRequest',
    403: 'apiErrors.uploads.image.noPermission',
    413: 'apiErrors.uploads.image.tooLarge'
  },
  '/api/v1/uploads/file': {
    400: 'apiErrors.uploads.file.badRequest',
    403: 'apiErrors.uploads.file.noPermission',
    413: 'apiErrors.uploads.file.tooLarge'
  },
  '/api/v1/roles': {
    400: 'apiErrors.roles.create.badRequest',
    403: 'apiErrors.roles.create.noPermission',
    409: 'apiErrors.roles.create.nameExists'
  },
  '/api/v1/roles/{id}': {
    400: 'apiErrors.roles.update.badRequest',
    403: 'apiErrors.roles.update.noPermission',
    404: 'apiErrors.roles.notFound'
  },
  '/api/v1/notifications/{id}/read': {
    404: 'apiErrors.notifications.notFound'
  },
  '/api/v1/patient-attachments': {
    400: 'apiErrors.attachments.create.badRequest',
    403: 'apiErrors.attachments.create.noPermission'
  },
  '/api/v1/patient-attachments/{id}': {
    403: 'apiErrors.attachments.delete.noPermission',
    404: 'apiErrors.attachments.notFound'
  }
};

function normalizeEndpoint(endpoint: string): string {
  return endpoint
    .replace(/\/[a-f0-9-]{36}/gi, '/{id}')
    .replace(/\/\d+/g, '/{id}')
    .replace(/\{[^}]+\}/g, '{id}');
}

function getEndpointErrorKey(
  endpoint: string,
  status: number
): string | undefined {
  const normalized = normalizeEndpoint(endpoint);
  for (const [pattern, config] of Object.entries(ENDPOINT_ERROR_MAP)) {
    const normalizedPattern = normalizeEndpoint(pattern);
    if (normalized === normalizedPattern || endpoint === pattern) {
      const errorKey = config[status];
      if (errorKey) return errorKey;
    }
  }
  return undefined;
}

function getStatusDefaultKey(status: number): string | undefined {
  return STATUS_DEFAULTS[status as HttpStatusCode];
}

function getErrorCodeKey(code: string): string | undefined {
  return ERROR_CODE_TO_I18N_KEY[code];
}

export function getErrorTranslation(
  t: TFunction,
  code: string | undefined,
  status: number | undefined,
  endpoint: string | undefined
): string {
  if (endpoint && status) {
    const endpointKey = getEndpointErrorKey(endpoint, status);
    if (endpointKey) {
      const translated = t(endpointKey, { defaultValue: '' });
      if (translated && translated !== endpointKey) {
        return translated;
      }
    }
  }

  if (code) {
    const codeKey = getErrorCodeKey(code);
    if (codeKey) {
      const translated = t(codeKey, { defaultValue: '' });
      if (translated && translated !== codeKey) {
        return translated;
      }
    }
  }

  if (status) {
    const statusKey = getStatusDefaultKey(status);
    if (statusKey) {
      const translated = t(statusKey, { defaultValue: '' });
      if (translated && translated !== statusKey) {
        return translated;
      }
    }
    const inferredCode = HTTP_STATUS_TO_ERROR_CODE[status];
    if (inferredCode) {
      const inferredKey = getErrorCodeKey(inferredCode);
      if (inferredKey) {
        const translated = t(inferredKey, { defaultValue: '' });
        if (translated && translated !== inferredKey) {
          return translated;
        }
      }
    }
  }

  return t(DEFAULT_ERROR_MESSAGE);
}

export { normalizeEndpoint, getEndpointErrorKey, getStatusDefaultKey };
