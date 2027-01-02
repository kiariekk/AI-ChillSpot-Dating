import { Doc, Id } from "../_generated/dataModel";
import { MutationCtx, QueryCtx } from "../_generated/server";
import { getAllMatchesForUser, getOtherUserId } from "./utils";

/**
 * Who can see whom. Someone is hidden from another person when:
 * - either of the two has blocked the other, or
 * - their account is suspended, which hides them from everyone.
 *
 * Hidden people can't be seen, liked or messaged. Nothing is deleted, so
 * unblocking or lifting a suspension brings chats back.
 *
 * Anything new that shows one person to another must check this: use
 * getVisibleUser for one person, getVisibleMatches for matches, or
 * getHiddenUserIds together with isActive for a longer list.
 */

/** False if the account doesn't exist or is suspended. */
export function isActive(user: Doc<"users"> | null): user is Doc<"users"> {
  return user !== null && !user.suspension;
}

/** The other person, or null if the viewer isn't allowed to see them. */
export async function getVisibleUser(
  ctx: QueryCtx | MutationCtx,
  viewerId: Id<"users">,
  otherId: Id<"users">,
): Promise<Doc<"users"> | null> {
  const other = await ctx.db.get(otherId);
  if (!isActive(other) || (await isBlockedBetween(ctx, viewerId, otherId))) {
    return null;
  }
  return other;
}

/** True if either person has blocked the other. */
async function isBlockedBetween(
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

/**
 * Everyone this user has blocked, plus everyone who has blocked them. Suspended
 * people aren't in here, so check isActive as well.
 */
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

/** The user's matches with people they can see, and who each one is. */
export async function getVisibleMatches(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
): Promise<{ match: Doc<"matches">; otherUser: Doc<"users"> }[]> {
  const hiddenIds = await getHiddenUserIds(ctx, userId);
  const visible = [];
  for (const match of await getAllMatchesForUser(ctx, userId)) {
    const otherUserId = getOtherUserId(match, userId);
    if (hiddenIds.has(otherUserId)) continue;
    const otherUser = await ctx.db.get(otherUserId);
    if (isActive(otherUser)) visible.push({ match, otherUser });
  }
  return visible;
}
