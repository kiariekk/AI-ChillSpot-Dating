import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getMatchForUser, requireUser } from "./lib/auth";
import { getVisibleMatches } from "./lib/blocks";
import { toPublicProfile } from "./lib/profiles";
import { getOtherUserId } from "./lib/utils";
import { validMessage } from "./lib/validation";

// Get messages for one of the signed-in user's matches.
// Returns null if the match isn't theirs, or either person has blocked the other.
export const getMessages = query({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!(await getMatchForUser(ctx, args.matchId, user._id))) return null;

    return await ctx.db
      .query("messages")
      .withIndex("by_match_and_time", (q) => q.eq("matchId", args.matchId))
      .collect();
  },
});

// Send a message as the signed-in user
export const sendMessage = mutation({
  args: {
    matchId: v.id("matches"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!(await getMatchForUser(ctx, args.matchId, user._id))) {
      throw new ConvexError("This chat isn't available");
    }

    return await ctx.db.insert("messages", {
      matchId: args.matchId,
      senderId: user._id,
      content: validMessage(args.content),
      createdAt: Date.now(),
      read: false,
    });
  },
});

// Mark messages sent to the signed-in user as read
export const markAsRead = mutation({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!(await getMatchForUser(ctx, args.matchId, user._id))) {
      throw new ConvexError("This chat isn't available");
    }

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_match", (q) => q.eq("matchId", args.matchId))
      .filter((q) =>
        q.and(
          q.neq(q.field("senderId"), user._id),
          q.eq(q.field("read"), false)
        )
      )
      .collect();

    for (const message of messages) {
      await ctx.db.patch(message._id, { read: true });
    }
  },
});

// Get unread message count for the signed-in user
export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const allMatches = await getVisibleMatches(ctx, user._id);

    let unreadCount = 0;

    for (const match of allMatches) {
      const unreadMessages = await ctx.db
        .query("messages")
        .withIndex("by_match", (q) => q.eq("matchId", match._id))
        .filter((q) =>
          q.and(
            q.neq(q.field("senderId"), user._id),
            q.eq(q.field("read"), false),
          ),
        )
        .collect();

      unreadCount += unreadMessages.length;
    }

    return unreadCount;
  },
});

// Get last message for each match (for chat list preview)
export const getMatchesWithLastMessage = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const allMatches = await getVisibleMatches(ctx, user._id);

    const matchesWithDetails = await Promise.all(
      allMatches.map(async (match) => {
        const otherUserId = getOtherUserId(match, user._id);
        const otherUser = await ctx.db.get(otherUserId);

        const messages = await ctx.db
          .query("messages")
          .withIndex("by_match_and_time", (q) => q.eq("matchId", match._id))
          .order("desc")
          .take(1);

        const lastMessage = messages[0] || null;

        const unreadCount = await ctx.db
          .query("messages")
          .withIndex("by_match", (q) => q.eq("matchId", match._id))
          .filter((q) =>
            q.and(
              q.neq(q.field("senderId"), user._id),
              q.eq(q.field("read"), false),
            ),
          )
          .collect();

        return {
          ...match,
          otherUser: otherUser && (await toPublicProfile(ctx, otherUser)),
          lastMessage,
          unreadCount: unreadCount.length,
        };
      }),
    );

    // Sort by last message time or match time
    return matchesWithDetails.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt || a.matchedAt;
      const bTime = b.lastMessage?.createdAt || b.matchedAt;
      return bTime - aTime;
    });
  },
});
