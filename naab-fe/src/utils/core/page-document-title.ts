export function applyPageDocumentTitle(
  pageTitle: string,
  appName: string
): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.title =
    pageTitle === appName ? appName : `${pageTitle} | ${appName}`;
}
