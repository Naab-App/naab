import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { findDentistByMember } from "./authz/dentist";

export const DEFAULT_DENTIST_COLOR = "#4f46e5";
export const DEFAULT_DENTIST_COMMISSION_RATE = 0;
export const DEFAULT_INVITED_DENTIST_COMMISSION_RATE = 20;
export const DEFAULT_OWNER_DENTIST_COMMISSION_RATE = 100;


export async function insertDefaultDentistForMember(
  ctx: MutationCtx,
  args: {
    memberId: Id<"clinicMembers">;
    at: number;
    commissionRate?: number;
    licenseNumber?: string;
    specialization?: string;
  }
): Promise<Id<"dentists">> {
  const existing = await findDentistByMember(ctx, args.memberId);
  if (existing) {
    return existing._id;
  }

  return await ctx.db.insert("dentists", {
    memberId: args.memberId,
    licenseNumber: args.licenseNumber,
    specialization: args.specialization,
    color: DEFAULT_DENTIST_COLOR,
    commissionRate: args.commissionRate ?? DEFAULT_DENTIST_COMMISSION_RATE,
    createdAt: args.at,
    updatedAt: args.at,
  });
}
