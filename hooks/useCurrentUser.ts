import { useUser } from "@clerk/clerk-expo";
import { useConvexAuth, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";

/**
 * Hook to get the signed-in user's own Convex profile.
 * The server finds the profile from the sign-in token, so the query waits until
 * Convex has checked that token. Other queries should wait for `currentUser`.
 */
export function useCurrentUser() {
  const { user: clerkUser, isLoaded } = useUser();
  const { isAuthenticated } = useConvexAuth();

  const currentUser = useQuery(
    api.users.getCurrent,
    isAuthenticated ? {} : "skip",
  );

  return {
    /** The current user's Convex profile (null before onboarding) */
    currentUser,
    /** The Clerk user object */
    clerkUser,
    /** Whether Clerk has finished loading */
    isLoaded,
    /** True while Clerk is loading or Convex query is pending */
    isLoading: !isLoaded || currentUser === undefined,
  };
}
