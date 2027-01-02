import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Why someone was reported or suspended. The app has wording for each one.
export const reportReason = v.union(
  v.literal("fake"),
  v.literal("scam"),
  v.literal("threatening"),
  v.literal("sexual"),
  v.literal("underage"),
  v.literal("in_person"),
  v.literal("other"),
);

export default defineSchema({
  // Users table with profile data and embedding for AI matching
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    dateOfBirth: v.optional(v.number()), // Unix timestamp of birth date (optional for legacy data)
    age: v.number(), // Computed from dateOfBirth on write, or stored directly for legacy data
    gender: v.string(),
    bio: v.string(),
    lookingFor: v.array(v.string()), // Genders interested in
    ageRange: v.object({
      min: v.number(),
      max: v.number(),
    }),
    interests: v.array(v.string()),
    photos: v.array(v.string()),
    embedding: v.optional(v.array(v.float64())), // 1536-dim vector from OpenAI
    location: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
      })
    ),
    maxDistance: v.optional(v.number()), // in miles
    // Set while the account is suspended (see safety.ts). The person is told the
    // reason, but never the note.
    suspension: v.optional(
      v.object({
        reason: reportReason,
        note: v.string(),
        suspendedAt: v.number(),
      })
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_suspendedAt", ["suspension.suspendedAt"])
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: 1536,
      filterFields: ["gender", "age"],
    }),

  // Matches table for mutual likes
  matches: defineTable({
    user1Id: v.id("users"),
    user2Id: v.id("users"),
    matchedAt: v.number(),
    aiExplanation: v.optional(v.string()), // LLM-generated explanation
  })
    .index("by_user1", ["user1Id"])
    .index("by_user2", ["user2Id"]),

  // Swipes table for tracking likes/rejects
  swipes: defineTable({
    swiperId: v.id("users"),
    swipedId: v.id("users"),
    action: v.union(v.literal("like"), v.literal("reject")),
    createdAt: v.number(),
  })
    .index("by_swiper", ["swiperId"])
    .index("by_swiped", ["swipedId"])
    .index("by_swiper_and_swiped", ["swiperId", "swipedId"]),

  // Messages table for chat
  messages: defineTable({
    matchId: v.id("matches"),
    senderId: v.id("users"),
    content: v.string(),
    createdAt: v.number(),
    read: v.boolean(),
  })
    .index("by_match", ["matchId"])
    .index("by_match_and_time", ["matchId", "createdAt"]),

  // Daily picks for AI-curated matches (3 per day)
  dailyPicks: defineTable({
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
          v.literal("passed")
        ),
      })
    ),
    generatedAt: v.number(),
    expiresAt: v.number(),
  }).index("by_user", ["userId"]),

  // One row per block. It hides both people from each other.
  blocks: defineTable({
    blockerId: v.id("users"),
    blockedId: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_blocker_and_blocked", ["blockerId", "blockedId"])
    .index("by_blocked", ["blockedId"]),

  // Reports about a person, reviewed by the ChillSpot team (see safety.ts)
  reports: defineTable({
    reporterId: v.id("users"),
    reportedId: v.id("users"),
    reason: reportReason,
    details: v.optional(v.string()),
    profile: v.object({
      name: v.string(),
      age: v.number(),
      bio: v.string(),
      photos: v.array(v.string()),
    }), // The reported profile as it was at the time
    status: v.union(v.literal("open"), v.literal("closed")),
    reviewNote: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_reported", ["reportedId"]),
});
