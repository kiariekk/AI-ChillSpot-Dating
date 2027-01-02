import { Auth, UserIdentity } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import { Doc, Id } from "../_generated/dataModel";
import { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";
import { isBlockedBetween } from "./blocks";

/**
 * Who is calling always comes from the verified sign-in token, never from an
 * argument. Every public function must start with one of these helpers.
 */

/** The signed-in caller. Throws when signed out. */
export async function requireIdentity(ctx: {
  auth: Auth;
}): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Please sign in first");
  return identity;
}

/** The caller's profile, or null before onboarding. Throws when signed out. */
export async function getCurrentUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users"> | null> {
  const identity = await requireIdentity(ctx);
  return await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
    .first();
}

/** The caller's profile. Throws when signed out or before onboarding. */
export async function requireUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await getCurrentUser(ctx);
  if (!user) throw new ConvexError("Please finish setting up your profile");
  return user;
}

/** Same as requireUser, for actions (which can't read the database directly). */
export async function requireUserInAction(
  ctx: ActionCtx,
): Promise<Doc<"users">> {
  const identity = await requireIdentity(ctx);
  const user: Doc<"users"> | null = await ctx.runQuery(
    internal.users.getByClerkIdInternal,
    { clerkId: identity.subject },
  );
  if (!user) throw new ConvexError("Please finish setting up your profile");
  return user;
}

/**
 * The match, or null if it doesn't exist, the user isn't part of it, or one of
 * the two has blocked the other.
 */
export async function getMatchForUser(
  ctx: QueryCtx | MutationCtx,
  matchId: Id<"matches">,
  userId: Id<"users">,
): Promise<Doc<"matches"> | null> {
  const match = await ctx.db.get(matchId);
  if (!match || (match.user1Id !== userId && match.user2Id !== userId)) {
    return null;
  }
  return (await isBlockedBetween(ctx, match.user1Id, match.user2Id))
    ? null
    : match;
}
