import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { safeDeleteObject } from "../lib/s3";

export const deleteObject = internalAction({
  args: {
    key: v.string(),
  },
  handler: async (_ctx, args) => {
    await safeDeleteObject(args.key);
  },
});
