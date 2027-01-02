import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSignedIn } from "./lib/auth";

// Signed in and not suspended is enough here: photos are uploaded during onboarding, before the
// caller has a profile.

// Generate upload URL for client-side uploads
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireSignedIn(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// Get URL for a stored file
export const getUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireSignedIn(ctx);
    return await ctx.storage.getUrl(args.storageId);
  },
});
