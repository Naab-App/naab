export const keys = {
  all: ['auth'] as const,
  session: ['auth', 'session'] as const,
  getSession: ['auth', 'session'] as const
};

export const authKeys = keys;
