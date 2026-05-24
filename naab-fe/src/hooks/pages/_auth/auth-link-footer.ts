import type { FileRouteTypes } from '@/routeTree.gen';
import { useTranslation } from 'react-i18next';

interface UseAuthTranslatedLinkFooterProps {
  translationPrefix: string;
  promptKey?: string;
  linkLabelKey: string;
  to: FileRouteTypes['fullPaths'];
  search?: { invitationId?: string };
}

export function useAuthTranslatedLinkFooter(
  props: UseAuthTranslatedLinkFooterProps
) {
  const { t } = useTranslation();

  const resolvePrefixedKey = (key?: string) =>
    key ? t(`${props.translationPrefix}.${key}`) : undefined;

  return {
    to: props.to,
    search: props.search,
    prompt: resolvePrefixedKey(props.promptKey),
    linkLabel: t(`${props.translationPrefix}.${props.linkLabelKey}`)
  };
}
