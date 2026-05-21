import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { createAuthedUser, makeTest } from "./helpers";

test("temporary bootstrap email is super admin in getCurrentUser before DB flag", async () => {
  const { authed } = await createAuthedUser(makeTest(), {
    name: "Bootstrap",
    email: "omarxherbawi@gmail.com",
  });
  expect((await authed.query(api.users.getCurrentUser, {}))?.isSuperAdmin).toBe(
    true,
  );
});
