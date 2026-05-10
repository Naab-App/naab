export interface ClientEnvironmentSummary {
  os: string;
  browser: string;
  dateTime: string;
  timeZone: string;
  pageUrl: string;
  screen: string;
  viewport: string;
  uiLanguage: string;
  browserLanguages: string;
}

export interface NavigatorUserAgentData {
  platform?: string;
  brands?: readonly { brand: string; version: string }[];
}
