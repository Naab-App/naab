import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { buildSearchText } from "./searchText";
import { formatUserDisplayName } from "./users";

type WriteCtx = Pick<MutationCtx, "db">;

export async function refreshStaffMemberSearchText(
  ctx: WriteCtx,
  memberId: Id<"clinicMembers">,
): Promise<void> {
  const member = await ctx.db.get(memberId);
  if (!member) {
    return;
  }

  const [user, role] = await Promise.all([
    ctx.db.get(member.userId),
    ctx.db.get(member.roleId),
  ]);
  const searchText = buildSearchText(
    user ? formatUserDisplayName(user) : null,
    user?.email,
    role?.name,
  );

  if (member.searchText !== searchText) {
    await ctx.db.patch(member._id, { searchText });
  }
}
