export type RequiredEnvKey =
  | 'VITE_WHATSAPP_NUMBER'
  | 'VITE_GOOGLE_OAUTH_CLIENT_ID';

export type AppEnv = Record<RequiredEnvKey, string> & {
  VITE_ENABLE_GOOGLE_OAUTH: boolean;
};
