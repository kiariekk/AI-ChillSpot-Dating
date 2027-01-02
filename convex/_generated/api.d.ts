/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as files from "../files.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_compatibility from "../lib/compatibility.js";
import type * as lib_distance from "../lib/distance.js";
import type * as lib_openai from "../lib/openai.js";
import type * as lib_photos from "../lib/photos.js";
import type * as lib_profiles from "../lib/profiles.js";
import type * as lib_utils from "../lib/utils.js";
import type * as lib_validation from "../lib/validation.js";
import type * as lib_visibility from "../lib/visibility.js";
import type * as matches from "../matches.js";
import type * as messages from "../messages.js";
import type * as safety from "../safety.js";
import type * as sampleData_demoConversations from "../sampleData/demoConversations.js";
import type * as sampleData_demoProfiles from "../sampleData/demoProfiles.js";
import type * as seed from "../seed.js";
import type * as swipes from "../swipes.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  files: typeof files;
  "lib/auth": typeof lib_auth;
  "lib/compatibility": typeof lib_compatibility;
  "lib/distance": typeof lib_distance;
  "lib/openai": typeof lib_openai;
  "lib/photos": typeof lib_photos;
  "lib/profiles": typeof lib_profiles;
  "lib/utils": typeof lib_utils;
  "lib/validation": typeof lib_validation;
  "lib/visibility": typeof lib_visibility;
  matches: typeof matches;
  messages: typeof messages;
  safety: typeof safety;
  "sampleData/demoConversations": typeof sampleData_demoConversations;
  "sampleData/demoProfiles": typeof sampleData_demoProfiles;
  seed: typeof seed;
  swipes: typeof swipes;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
