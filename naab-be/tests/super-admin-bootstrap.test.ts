import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { makeTest } from "./helpers";

test("temporary bootstrap email is super admin in getCurrentUser before DB flag", async () => {
  const t = makeTest();
  const email = "omarxherbawi@gmail.com";
  const userId = await t.run(async (ctx) => {
    return await ctx.db.insert("users", {
      name: "Bootstrap",
      email,
      emailVerificationTime: Date.now(),
    });
  });

  const asUser = t.withIdentity({
    subject: userId,
    tokenIdentifier: `token|${userId}`,
  });

  const me = await asUser.query(api.users.getCurrentUser, {});
  expect(me?.isSuperAdmin).toBe(true);
});
