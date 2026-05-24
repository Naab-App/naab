import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { findDentistByMember } from "./authz/dentist";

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
    color: "#4f46e5",
    commissionRate: args.commissionRate ?? 0,
    createdAt: args.at,
    updatedAt: args.at,
  });
}
