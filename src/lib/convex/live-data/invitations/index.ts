import { hooks } from './hooks';
import { keys } from './keys';
import { functions } from './requests';

export const invitations = {
  hooks,
  keys,
  functions
};

export type {
  AcceptInvitationRequest,
  AcceptInvitationResponse,
  PendingInvitationClinic,
  PendingInvitationInviter,
  PendingInvitationItem,
  RejectInvitationRequest,
  RejectInvitationResponse
} from '../common/api-types';
