import { internal } from '../../_generated/api';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { readAuthStringParam, type AuthorizeCtx, type AuthProviderParams } from './params';

export async function authorizeAdminImpersonation(
  params: AuthProviderParams,
  ctx: AuthorizeCtx
) {
  const ticket = readAuthStringParam(params, 'ticket');
  if (!ticket) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  return await ctx.runMutation(
    internal.adminUsers.consumeImpersonationTicket,
    { ticket }
  );
}
