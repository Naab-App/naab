import { v } from "convex/values";
import { clinicQuery } from "./functions";
import { clampLimit } from "./lib/listing";
import { literalUnion } from "./lib/validators";
import {
  SEARCH_BUCKETS,
  emptyCommandPaletteResults,
  runCommandPaletteSearch,
} from "./model/commandPalette/search";
import { normalizeSearchTerm } from "./model/searchText";

const searchBucketValidator = literalUnion(SEARCH_BUCKETS);

export const unifiedEntitySearch = clinicQuery({
  args: {
    clinicId: v.optional(v.id("clinics")),
    search: v.string(),
    limitPerGroup: v.optional(v.number()),
    buckets: v.optional(v.array(searchBucketValidator)),
  },
  handler: async (ctx, args) => {
    const search = args.search.trim();
    const searchTerm = normalizeSearchTerm(search);
    if (searchTerm === null && !args.buckets?.length) {
      return emptyCommandPaletteResults();
    }

    return runCommandPaletteSearch(ctx, {
      search,
      searchTerm,
      limit: clampLimit(args.limitPerGroup, 5, 200),
      buckets: args.buckets,
    });
  },
});
