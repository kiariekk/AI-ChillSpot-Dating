import { Doc, Id } from "../_generated/dataModel";
import { MutationCtx, QueryCtx } from "../_generated/server";
import { getAllMatchesForUser, getOtherUserId } from "./utils";

/**
 * A block works both ways: neither person can see, like or message the other.
 * Nothing is deleted, so unblocking brings their chat back.
 *
 * Anything new that shows one person to another must check one of these.
 */

/** True if either person has blocked the other. */
export async function isBlockedBetween(
  ctx: QueryCtx | MutationCtx,
  userA: Id<"users">,
  userB: Id<"users">,
): Promise<boolean> {
  return (
    (await getBlock(ctx, userA, userB)) !== null ||
    (await getBlock(ctx, userB, userA)) !== null
  );
}

/** The block one person placed on another, if there is one. */
export async function getBlock(
  ctx: QueryCtx | MutationCtx,
  blockerId: Id<"users">,
  blockedId: Id<"users">,
): Promise<Doc<"blocks"> | null> {
  return await ctx.db
    .query("blocks")
    .withIndex("by_blocker_and_blocked", (q) =>
      q.eq("blockerId", blockerId).eq("blockedId", blockedId),
    )
    .first();
}

/** Everyone this user has blocked, plus everyone who has blocked them. */
export async function getHiddenUserIds(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
): Promise<Set<Id<"users">>> {
  const placed = await ctx.db
    .query("blocks")
    .withIndex("by_blocker_and_blocked", (q) => q.eq("blockerId", userId))
    .collect();
  const received = await ctx.db
    .query("blocks")
    .withIndex("by_blocked", (q) => q.eq("blockedId", userId))
    .collect();
  return new Set([
    ...placed.map((block) => block.blockedId),
    ...received.map((block) => block.blockerId),
  ]);
}

/** The user's matches, without people on either side of a block. */
export async function getVisibleMatches(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
): Promise<Doc<"matches">[]> {
  const hidden = await getHiddenUserIds(ctx, userId);
  const matches = await getAllMatchesForUser(ctx, userId);
  return matches.filter((match) => !hidden.has(getOtherUserId(match, userId)));
}
