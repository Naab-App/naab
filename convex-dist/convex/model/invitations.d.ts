import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
type WriteCtx = MutationCtx;
export interface CreateMemberInvitationInput {
    clinicId: Id<'clinics'>;
    inviterId: Id<'users'>;
    email: string;
    roleId: Id<'roles'>;
}
export interface CreateMemberInvitationResult {
    memberId: Id<'clinicMembers'>;
    userId: Id<'users'>;
}
export declare function createMemberInvitation(ctx: WriteCtx, input: CreateMemberInvitationInput): Promise<CreateMemberInvitationResult>;
export declare function acceptMemberInvitation(ctx: WriteCtx, params: {
    userId: Id<'users'>;
    clinicId: Id<'clinics'>;
}): Promise<{
    memberId: Id<'clinicMembers'>;
    clinicId: Id<'clinics'>;
}>;
export declare function declineMemberInvitation(ctx: WriteCtx, params: {
    userId: Id<'users'>;
    clinicId: Id<'clinics'>;
}): Promise<{
    memberId: Id<'clinicMembers'>;
}>;
export declare function cancelMemberInvitation(ctx: WriteCtx, params: {
    clinicId: Id<'clinics'>;
    memberId: Id<'clinicMembers'>;
}): Promise<{
    memberId: Id<'clinicMembers'>;
}>;
export {};
