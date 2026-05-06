import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
export declare const DEFAULT_DENTIST_COLOR = "#4f46e5";
export declare const DEFAULT_DENTIST_COMMISSION_RATE = 0;
export declare const DEFAULT_INVITED_DENTIST_COMMISSION_RATE = 20;
export declare const DEFAULT_OWNER_DENTIST_COMMISSION_RATE = 100;
export declare function insertDefaultDentistForMember(ctx: MutationCtx, args: {
    memberId: Id<"clinicMembers">;
    at: number;
    commissionRate?: number;
    licenseNumber?: string;
    specialization?: string;
}): Promise<Id<"dentists">>;
