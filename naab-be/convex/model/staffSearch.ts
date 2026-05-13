import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { buildSearchText } from "./searchText";
import { formatUserDisplayName } from "./users";

type ReadCtx = Pick<QueryCtx, "db"> | Pick<MutationCtx, "db">;
type WriteCtx = Pick<MutationCtx, "db">;

export async function buildStaffMemberSearchText(
  ctx: ReadCtx,
  member: Doc<"clinicMembers">,
): Promise<string> {
  const [user, role] = await Promise.all([
    ctx.db.get(member.userId),
    ctx.db.get(member.roleId),
  ]);

  return buildSearchText(
    user ? formatUserDisplayName(user) : null,
    user?.email,
    role?.name,
  );
}

export async function refreshStaffMemberSearchText(
  ctx: WriteCtx,
  memberId: Id<"clinicMembers">,
): Promise<void> {
  const member = await ctx.db.get(memberId);
  if (!member) {
    return;
  }

  const searchText = await buildStaffMemberSearchText(ctx, member);
  if (member.searchText !== searchText) {
    await ctx.db.patch(member._id, { searchText });
  }
}
