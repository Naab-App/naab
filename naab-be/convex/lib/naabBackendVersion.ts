import { NAAB_BACKEND_DEPLOY_VERSION } from './naabBackendVersion.generated';

/** Random backend deploy label returned by Convex and `GET /version`. */
export const NAAB_BACKEND_VERSION = NAAB_BACKEND_DEPLOY_VERSION;

/** Random backend deploy label returned by `GET /http/build` self-hosted. */
export const NAAB_BACKEND_BUILD = NAAB_BACKEND_DEPLOY_VERSION;
