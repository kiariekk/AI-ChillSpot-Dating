import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  internalQuery,
  query,
} from "./_generated/server";
import {
  getMatchForUser,
  requireUser,
  requireUserInAction,
} from "./lib/auth";
import { getHiddenUserIds, getVisibleMatches } from "./lib/blocks";
import { areUsersCompatible } from "./lib/compatibility";
import { generateChatCompletion } from "./lib/openai";
import { PublicProfile, toPublicProfile } from "./lib/profiles";
import { getOtherUserId } from "./lib/utils";

// Types for vector search results
interface VectorSearchResult {
  _id: Id<"users">;
  _score: number;
}

// Get all matches for the signed-in user
export const getMatches = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const allMatches = await getVisibleMatches(ctx, user._id);

    // Get the other user's profile for each match (with resolved photos)
    const matchesWithProfiles = await Promise.all(
      allMatches.map(async (match) => {
        const otherUserId = getOtherUserId(match, user._id);
        const otherUser = await ctx.db.get(otherUserId);
        return {
          ...match,
          otherUser: otherUser && (await toPublicProfile(ctx, otherUser)),
        };
      }),
    );

    return matchesWithProfiles.sort((a, b) => b.matchedAt - a.matchedAt);
  },
});

// Get the signed-in user's match with another user, if there is one
export const checkMatch = query({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const allMatches = await getVisibleMatches(ctx, user._id);
    return (
      allMatches.find(
        (match) => getOtherUserId(match, user._id) === args.otherUserId,
      ) ?? null
    );
  },
});

// Create a match (internal - called when mutual like detected)
export const createMatch = internalMutation({
  args: {
    user1Id: v.id("users"),
    user2Id: v.id("users"),
  },
  handler: async (ctx, args): Promise<Id<"matches">> => {
    return await ctx.db.insert("matches", {
      user1Id: args.user1Id,
      user2Id: args.user2Id,
      matchedAt: Date.now(),
    });
  },
});

// Update match with AI explanation
export const updateMatchExplanation = internalMutation({
  args: {
    matchId: v.id("matches"),
    aiExplanation: v.string(),
  },
  handler: async (ctx, args): Promise<void> => {
    await ctx.db.patch(args.matchId, {
      aiExplanation: args.aiExplanation,
    });
  },
});

// The same check as getMatchForUser, for actions
export const getMatchForUserInternal = internalQuery({
  args: { matchId: v.id("matches"), userId: v.id("users") },
  handler: async (ctx, args) => {
    return await getMatchForUser(ctx, args.matchId, args.userId);
  },
});

// Get one of the signed-in user's matches with both profiles (with resolved
// photos). Returns null if the match isn't theirs, or either person has blocked
// the other.
export const getMatchWithUsers = query({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const match = await getMatchForUser(ctx, args.matchId, user._id);
    if (!match) return null;

    const user1 = await ctx.db.get(match.user1Id);
    const user2 = await ctx.db.get(match.user2Id);

    if (!user1 || !user2) return null;

    return {
      ...match,
      user1: await toPublicProfile(ctx, user1),
      user2: await toPublicProfile(ctx, user2),
    };
  },
});

// Generate AI explanation for one of the signed-in user's matches
export const generateMatchExplanation = action({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args): Promise<string> => {
    const user = await requireUserInAction(ctx);
    const match = await ctx.runQuery(internal.matches.getMatchForUserInternal, {
      matchId: args.matchId,
      userId: user._id,
    });

    if (!match) throw new ConvexError("This match isn't available");

    // Each explanation costs money, so make it once
    if (match.aiExplanation) return match.aiExplanation;

    const user1 = await ctx.runQuery(internal.users.getInternal, {
      id: match.user1Id,
    });
    const user2 = await ctx.runQuery(internal.users.getInternal, {
      id: match.user2Id,
    });

    if (!user1 || !user2) throw new Error("Users not found");

    const prompt: string = `You are a friendly matchmaker. Given these two dating profiles, explain in 2-3 warm, encouraging sentences why they would be compatible. Be specific about their shared interests.

Profile 1:
Name: ${user1.name}
Bio: ${user1.bio}
Interests: ${user1.interests.join(", ")}

Profile 2:
Name: ${user2.name}
Bio: ${user2.bio}
Interests: ${user2.interests.join(", ")}

Write a brief, personalized match explanation:`;

    const explanation: string = await generateChatCompletion(prompt, {
      maxTokens: 150,
      temperature: 0.7,
    });

    await ctx.runMutation(internal.matches.updateMatchExplanation, {
      matchId: args.matchId,
      aiExplanation: explanation,
    });

    return explanation;
  },
});

// ============================================
// DAILY PICKS - 3 premium AI-curated matches per day
// ============================================

// Types for daily picks
interface DailyPick {
  pickedUserId: Id<"users">;
  score: number;
  aiExplanation: string;
  sharedInterests: string[];
  status: "pending" | "liked" | "passed";
}

interface DailyPickWithUser extends DailyPick {
  user: PublicProfile;
}

// Get today's daily picks for the signed-in user
export const getDailyPicks = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await requireUser(ctx);
    const now = Date.now();

    // Find existing daily picks
    const existingPicks = await ctx.db
      .query("dailyPicks")
      .withIndex("by_user", (q) => q.eq("userId", currentUser._id))
      .first();

    // If no picks or expired, return null (frontend will trigger generation)
    if (!existingPicks || existingPicks.expiresAt < now) {
      return null;
    }

    // Get user profiles for each pick (with resolved photos)
    const hiddenIds = await getHiddenUserIds(ctx, currentUser._id);
    const picksWithUsers: DailyPickWithUser[] = [];

    for (const pick of existingPicks.picks) {
      if (hiddenIds.has(pick.pickedUserId)) continue;

      const user = await ctx.db.get(pick.pickedUserId);
      if (user) {
        picksWithUsers.push({
          ...pick,
          user: await toPublicProfile(ctx, user),
        });
      }
    }

    return {
      ...existingPicks,
      picks: picksWithUsers,
    };
  },
});

// Internal query for daily picks (used by actions)
export const getDailyPicksInternal = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("dailyPicks")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();
  },
});

// Save or update daily picks (internal)
export const saveDailyPicks = internalMutation({
  args: {
    userId: v.id("users"),
    picks: v.array(
      v.object({
        pickedUserId: v.id("users"),
        score: v.float64(),
        aiExplanation: v.string(),
        sharedInterests: v.array(v.string()),
        status: v.union(
          v.literal("pending"),
          v.literal("liked"),
          v.literal("passed"),
        ),
      }),
    ),
    generatedAt: v.number(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    // Delete any existing picks for this user
    const existing = await ctx.db
      .query("dailyPicks")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
    }

    // Insert new picks
    return await ctx.db.insert("dailyPicks", {
      userId: args.userId,
      picks: args.picks,
      generatedAt: args.generatedAt,
      expiresAt: args.expiresAt,
    });
  },
});

// Update pick status (like/pass)
export const updatePickStatus = internalMutation({
  args: {
    dailyPicksId: v.id("dailyPicks"),
    pickedUserId: v.id("users"),
    status: v.union(v.literal("liked"), v.literal("passed")),
  },
  handler: async (ctx, args) => {
    const dailyPicks = await ctx.db.get(args.dailyPicksId);
    if (!dailyPicks) return;

    const updatedPicks = dailyPicks.picks.map((pick) =>
      pick.pickedUserId === args.pickedUserId
        ? { ...pick, status: args.status }
        : pick,
    );

    await ctx.db.patch(args.dailyPicksId, { picks: updatedPicks });
  },
});

// Generate daily picks with AI explanations for the signed-in user
export const generateDailyPicks = action({
  args: {},
  handler: async (ctx): Promise<{ success: boolean; count: number }> => {
    const user = await requireUserInAction(ctx);

    if (!user.embedding) {
      throw new Error("User has no embedding");
    }

    // Picks cost money to make, so today's are only made once
    const existingPicks = await ctx.runQuery(
      internal.matches.getDailyPicksInternal,
      { userId: user._id },
    );
    if (existingPicks && existingPicks.expiresAt > Date.now()) {
      return { success: true, count: existingPicks.picks.length };
    }

    // Vector search for similar profiles
    const results: VectorSearchResult[] = await ctx.vectorSearch(
      "users",
      "by_embedding",
      {
        vector: user.embedding,
        limit: 30,
      },
    );

    const hiddenIds = new Set(
      await ctx.runQuery(internal.safety.getHiddenUserIdsInternal, {
        userId: user._id,
      }),
    );

    // Filter and get top 3 picks
    const topPicks: {
      userId: Id<"users">;
      score: number;
      user: Doc<"users">;
    }[] = [];

    for (const result of results) {
      if (topPicks.length >= 3) break;

      // Skip self
      if (result._id === user._id) continue;

      // Skip anyone on either side of a block
      if (hiddenIds.has(result._id)) continue;

      const candidate = await ctx.runQuery(internal.users.getInternal, {
        id: result._id,
      });

      if (!candidate) continue;

      // Check compatibility (gender, age, distance preferences)
      if (!areUsersCompatible(user, candidate)) continue;

      // Check if already swiped
      const existingSwipe = await ctx.runQuery(internal.swipes.getSwipe, {
        swiperId: user._id,
        swipedId: result._id,
      });

      if (existingSwipe) continue;

      topPicks.push({
        userId: result._id,
        score: result._score,
        user: candidate,
      });
    }

    if (topPicks.length === 0) {
      // No picks available
      const now = Date.now();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);

      await ctx.runMutation(internal.matches.saveDailyPicks, {
        userId: user._id,
        picks: [],
        generatedAt: now,
        expiresAt: midnight.getTime(),
      });

      return { success: true, count: 0 };
    }

    // Generate AI explanations for each pick
    const picksWithExplanations: DailyPick[] = [];

    for (const pick of topPicks) {
      // Find shared interests
      const sharedInterests = user.interests.filter((interest: string) =>
        pick.user.interests.includes(interest),
      );

      // Generate AI explanation
      const prompt = `You are a friendly matchmaker for a dating app. Given these two profiles, write ONE short, warm sentence (max 20 words) explaining why they might be compatible. Focus on their shared interests or complementary traits. Be specific and encouraging.

User 1:
Name: ${user.name}
Bio: ${user.bio}
Interests: ${user.interests.join(", ")}

User 2:
Name: ${pick.user.name}
Bio: ${pick.user.bio}
Interests: ${pick.user.interests.join(", ")}

Write a brief match insight:`;

      let aiExplanation = "You two seem like a great match!";

      try {
        aiExplanation = (
          await generateChatCompletion(prompt, {
            maxTokens: 60,
            temperature: 0.8,
          })
        ).trim();
      } catch (error) {
        console.error("Failed to generate AI explanation:", error);
      }

      picksWithExplanations.push({
        pickedUserId: pick.userId,
        score: pick.score,
        aiExplanation,
        sharedInterests,
        status: "pending",
      });
    }

    // Calculate expiry at midnight
    const now = Date.now();
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);

    // Save picks
    await ctx.runMutation(internal.matches.saveDailyPicks, {
      userId: user._id,
      picks: picksWithExplanations,
      generatedAt: now,
      expiresAt: midnight.getTime(),
    });

    return { success: true, count: picksWithExplanations.length };
  },
});

// Like or pass on one of the signed-in user's daily picks (creates swipe +
// checks for match)
export const actOnDailyPick = action({
  args: {
    pickedUserId: v.id("users"),
    action: v.union(v.literal("like"), v.literal("pass")),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ matched: boolean; matchId: Id<"matches"> | null }> => {
    const user = await requireUserInAction(ctx);

    // Get daily picks record
    const dailyPicks = await ctx.runQuery(
      internal.matches.getDailyPicksInternal,
      {
        userId: user._id,
      },
    );

    if (
      !dailyPicks?.picks.some((pick) => pick.pickedUserId === args.pickedUserId)
    ) {
      throw new ConvexError("That pick isn't available any more");
    }

    // Update pick status
    await ctx.runMutation(internal.matches.updatePickStatus, {
      dailyPicksId: dailyPicks._id,
      pickedUserId: args.pickedUserId,
      status: args.action === "like" ? "liked" : "passed",
    });

    // If liked, create a swipe (this will also check for mutual match)
    if (args.action === "like") {
      const swipeResult: { matched: boolean; matchId: Id<"matches"> | null } =
        await ctx.runMutation(internal.swipes.createSwipeInternal, {
          swiperId: user._id,
          swipedId: args.pickedUserId,
          action: "like",
        });

      return swipeResult;
    }

    // If passed, also record as a reject swipe so they don't appear again
    await ctx.runMutation(internal.swipes.createSwipeInternal, {
      swiperId: user._id,
      swipedId: args.pickedUserId,
      action: "reject",
    });

    return { matched: false, matchId: null };
  },
});
