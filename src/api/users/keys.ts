export const keys = {
  all: ['users'] as const,
  accountInfo: ['users', 'account-info'] as const,

  update: ['users', 'update'] as const,
  delete: ['users', 'delete'] as const,
  changeEmail: ['users', 'change-email'] as const,
  changePassword: ['users', 'change-password'] as const,
  sendVerificationEmail: ['users', 'send-verification-email'] as const,
  requestPasswordReset: ['users', 'request-password-reset'] as const,
  resetPassword: ['users', 'reset-password'] as const
};

export const usersKeys = keys;
