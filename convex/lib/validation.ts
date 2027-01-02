import { ConvexError } from "convex/values";
import { Doc } from "../_generated/dataModel";
import { MutationCtx } from "../_generated/server";
import { calculateAge } from "./utils";

// The phone checks these too, but a request can be sent without the app.
const MIN_AGE = 18;
const MAX_AGE = 120;
const MAX_NAME_LENGTH = 100;
const MAX_BIO_LENGTH = 1000;
const MAX_INTERESTS = 20;
const MAX_INTEREST_LENGTH = 50;
const MAX_PHOTOS = 6;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_REPORT_LENGTH = 1000;

type ProfileFields = Partial<
  Pick<
    Doc<"users">,
    | "name"
    | "dateOfBirth"
    | "bio"
    | "ageRange"
    | "interests"
    | "photos"
    | "location"
  >
>;

function check(ok: boolean, message: string): asserts ok {
  if (!ok) throw new ConvexError(message);
}

/** Checks the fields that don't need the database. */
export function assertValidProfile(fields: ProfileFields): void {
  const { name, dateOfBirth, bio, ageRange, interests, location } = fields;

  if (name !== undefined) {
    check(
      name.trim().length > 0 && name.length <= MAX_NAME_LENGTH,
      "Please enter a valid name",
    );
  }
  if (dateOfBirth !== undefined) {
    const age = calculateAge(dateOfBirth);
    check(age >= MIN_AGE, "You must be 18 or older to use ChillSpot");
    check(age <= MAX_AGE, "Please enter a valid birthday");
  }
  if (bio !== undefined) {
    check(bio.length <= MAX_BIO_LENGTH, "Your bio is too long");
  }
  if (ageRange !== undefined) {
    check(
      ageRange.min >= MIN_AGE && ageRange.min <= ageRange.max,
      "Please choose a valid age range",
    );
  }
  if (interests !== undefined) {
    check(
      interests.length <= MAX_INTERESTS &&
        interests.every((interest) => interest.length <= MAX_INTEREST_LENGTH),
      "Please choose fewer interests",
    );
  }
  if (location !== undefined) {
    check(
      Math.abs(location.latitude) <= 90 && Math.abs(location.longitude) <= 180,
      "That location isn't valid",
    );
  }
}

/**
 * New photos must be files uploaded to ChillSpot. An outside link would let
 * someone log the IP address of everyone who views their profile.
 */
export async function assertValidPhotos(
  ctx: MutationCtx,
  photos: string[],
  existingPhotos: string[] = [],
): Promise<void> {
  check(photos.length <= MAX_PHOTOS, "You can add up to 6 photos");

  for (const photo of photos) {
    if (existingPhotos.includes(photo)) continue;
    const storageId = ctx.db.system.normalizeId("_storage", photo);
    const file = storageId && (await ctx.db.system.get(storageId));
    check(!!file, "Please upload that photo again");
  }
}

/** Returns the message to save. */
export function validMessage(content: string): string {
  check(content.trim().length > 0, "Please type a message");
  check(content.length <= MAX_MESSAGE_LENGTH, "That message is too long");
  return content;
}

/** Returns the details to save with a report, if any were given. */
export function validReportDetails(
  reason: Doc<"reports">["reason"],
  details: string = "",
): string | undefined {
  const text = details.trim();
  check(reason !== "other" || text.length > 0, "Please tell us what happened");
  check(text.length <= MAX_REPORT_LENGTH, "Please shorten what you wrote");
  return text || undefined;
}
