import { AuthConfig } from "convex/server";

// Tells Convex to trust sign-in tokens from this app's Clerk instance.
// Set CLERK_JWT_ISSUER_DOMAIN on the Convex deployment (see README).
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
