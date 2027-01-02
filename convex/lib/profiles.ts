import { Doc } from "../_generated/dataModel";
import { QueryCtx } from "../_generated/server";
import { resolvePhotoUrls } from "./photos";

/**
 * What other people may see. Fields are listed one by one, so anything added to
 * the users table later stays private until it is added here on purpose.
 */
export interface PublicProfile {
  _id: Doc<"users">["_id"];
  name: string;
  age: number;
  gender: string;
  bio: string;
  lookingFor: string[];
  ageRange: { min: number; max: number };
  interests: string[];
  photos: string[];
}

/** Another person's profile, without location, birthday, Clerk ID or AI data. */
export async function toPublicProfile(
  ctx: QueryCtx,
  user: Doc<"users">,
): Promise<PublicProfile> {
  return {
    _id: user._id,
    name: user.name,
    age: user.age,
    gender: user.gender,
    bio: user.bio,
    lookingFor: user.lookingFor,
    ageRange: user.ageRange,
    interests: user.interests,
    photos: await resolvePhotoUrls(ctx, user.photos),
  };
}

/**
 * The caller's own profile, without the parts the app never needs. A suspended
 * person is told why, but the note stays private: it may mention who reported
 * them.
 */
export function toOwnProfile(user: Doc<"users">) {
  const {
    clerkId: _clerkId,
    embedding: _embedding,
    suspension,
    ...profile
  } = user;
  return {
    ...profile,
    suspension: suspension ? { reason: suspension.reason } : null,
  };
}
