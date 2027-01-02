import { v } from "convex/values";
import { internal } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";
import {
    action,
    internalAction,
    internalMutation,
    internalQuery,
    mutation,
    query
} from "./_generated/server";
import { getCurrentUser, requireIdentity, requireUser } from "./lib/auth";
import { approximateLocation } from "./lib/distance";
import { generateEmbedding } from "./lib/openai";
import { withResolvedPhotos } from "./lib/photos";
import { toOwnProfile, toPublicProfile } from "./lib/profiles";
import { buildProfileText, calculateAge } from "./lib/utils";
import { assertValidPhotos, assertValidProfile } from "./lib/validation";
import { getVisibleUser } from "./lib/visibility";

// Get the signed-in user's own profile (with resolved photo URLs).
// Returns null before onboarding. Works while suspended, so the app can say so.
export const getCurrent = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    return toOwnProfile(await withResolvedPhotos(ctx, user));
  },
});

// Get the signed-in user's own profile (raw data for editing - photos as storage IDs)
export const getCurrentRaw = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    return user ? toOwnProfile(user) : null;
  },
});

// Get another user's public profile (with resolved photo URLs).
// Returns null if it doesn't exist, is suspended, or either person has blocked
// the other.
export const get = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const currentUser = await requireUser(ctx);
    const user = await getVisibleUser(ctx, currentUser._id, args.id);
    return user ? await toPublicProfile(ctx, user) : null;
  },
});

// Internal query to find a user from their sign-in token (for actions)
export const getByClerkIdInternal = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

// Internal query to get user (for actions) - raw data without photo resolution
export const getInternal = internalQuery({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Internal query to get user with resolved photos (for actions that need displayable URLs)
export const getInternalWithPhotos = internalQuery({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.id);
    return withResolvedPhotos(ctx, user);
  },
});

// Create user profile (internal - called after embedding generation)
export const createProfile = internalMutation({
  args: {
    clerkId: v.string(),
    name: v.string(),
    dateOfBirth: v.number(), // Unix timestamp
    gender: v.string(),
    bio: v.string(),
    lookingFor: v.array(v.string()),
    ageRange: v.object({
      min: v.number(),
      max: v.number(),
    }),
    interests: v.array(v.string()),
    photos: v.array(v.string()),
    embedding: v.array(v.float64()),
    location: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
      })
    ),
    maxDistance: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<Id<"users">> => {
    // One profile per account, even if the request is sent twice
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .first();
    if (existing) return existing._id;

    await assertValidPhotos(ctx, args.photos);

    const now = Date.now();
    const age = calculateAge(args.dateOfBirth);
    return await ctx.db.insert("users", {
      ...args,
      ...(args.location && { location: approximateLocation(args.location) }),
      age, // Computed from dateOfBirth for vector index filtering
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Create the signed-in user's profile, with embedding generation
export const createProfileWithEmbedding = action({
  args: {
    name: v.string(),
    dateOfBirth: v.number(), // Unix timestamp
    gender: v.string(),
    bio: v.string(),
    lookingFor: v.array(v.string()),
    ageRange: v.object({
      min: v.number(),
      max: v.number(),
    }),
    interests: v.array(v.string()),
    photos: v.array(v.string()),
    location: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
      })
    ),
    maxDistance: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<Id<"users">> => {
    const { subject: clerkId } = await requireIdentity(ctx);

    const existing: Doc<"users"> | null = await ctx.runQuery(
      internal.users.getByClerkIdInternal,
      { clerkId },
    );
    if (existing) return existing._id;

    // Check before paying for an embedding
    assertValidProfile(args);

    // Combine profile data for embedding
    const profileText = buildProfileText(args.bio, args.interests);

    // Generate embedding using OpenAI
    const embedding: number[] = await generateEmbedding(profileText);

    // Store profile with embedding
    const userId: Id<"users"> = await ctx.runMutation(
      internal.users.createProfile,
      {
        ...args,
        clerkId,
        embedding,
      }
    );

    return userId;
  },
});

// Update the signed-in user's own profile
export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    dateOfBirth: v.optional(v.number()), // Unix timestamp
    gender: v.optional(v.string()),
    bio: v.optional(v.string()),
    lookingFor: v.optional(v.array(v.string())),
    ageRange: v.optional(
      v.object({
        min: v.number(),
        max: v.number(),
      })
    ),
    interests: v.optional(v.array(v.string())),
    photos: v.optional(v.array(v.string())),
    location: v.optional(
      v.object({
        latitude: v.number(),
        longitude: v.number(),
      })
    ),
    maxDistance: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<void> => {
    const user = await requireUser(ctx);
    assertValidProfile(args);
    if (args.photos) await assertValidPhotos(ctx, args.photos, user.photos);

    const { dateOfBirth, location, ...rest } = args;
    const updates = {
      ...rest,
      ...(location && { location: approximateLocation(location) }),
    };
    const filteredUpdates = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined)
    );

    // If dateOfBirth is updated, recalculate age
    const ageUpdate = dateOfBirth !== undefined 
      ? { dateOfBirth, age: calculateAge(dateOfBirth) }
      : {};

    await ctx.db.patch(user._id, {
      ...filteredUpdates,
      ...ageUpdate,
      updatedAt: Date.now(),
    });

    // Schedule embedding regeneration if bio or interests changed
    if (updates.bio !== undefined || updates.interests !== undefined) {
      await ctx.scheduler.runAfter(0, internal.users.updateEmbeddingInternal_action, {
        userId: user._id,
      });
    }
  },
});

// Internal mutation to update embedding
export const updateEmbeddingInternal = internalMutation({
  args: {
    userId: v.id("users"),
    embedding: v.array(v.float64()),
  },
  handler: async (ctx, args): Promise<void> => {
    await ctx.db.patch(args.userId, {
      embedding: args.embedding,
      updatedAt: Date.now(),
    });
  },
});

// Internal action to regenerate embedding after profile changes
export const updateEmbeddingInternal_action = internalAction({
  args: { userId: v.id("users") },
  handler: async (ctx, args): Promise<void> => {
    const user = await ctx.runQuery(internal.users.getInternal, {
      id: args.userId,
    });

    if (!user) throw new Error("User not found");

    const profileText = buildProfileText(user.bio, user.interests);

    const embedding: number[] = await generateEmbedding(profileText);

    await ctx.runMutation(internal.users.updateEmbeddingInternal, {
      userId: args.userId,
      embedding,
    });
  },
});
