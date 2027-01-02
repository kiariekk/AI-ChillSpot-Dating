import { ConvexError, v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  MutationCtx,
  query,
} from "./_generated/server";
import { requireUser } from "./lib/auth";
import { resolvePhotoUrls } from "./lib/photos";
import { getAllMatchesForUser, getOtherUserId } from "./lib/utils";
import { validReportDetails } from "./lib/validation";
import { getBlock, getHiddenUserIds } from "./lib/visibility";
import { reportReason } from "./schema";

const CHAT_MESSAGES_IN_REPORT = 50;

// ============================================
// BLOCKING
// ============================================

async function addBlock(
  ctx: MutationCtx,
  blockerId: Id<"users">,
  blockedId: Id<"users">,
): Promise<void> {
  if (await getBlock(ctx, blockerId, blockedId)) return;
  await ctx.db.insert("blocks", {
    blockerId,
    blockedId,
    createdAt: Date.now(),
  });
}

/** The other person, or an error if that's the caller or nobody. */
async function requireOtherUser(
  ctx: MutationCtx,
  user: Doc<"users">,
  otherId: Id<"users">,
): Promise<Doc<"users">> {
  const other = otherId === user._id ? null : await ctx.db.get(otherId);
  if (!other) throw new ConvexError("That profile isn't available");
  return other;
}

// Block someone. The other person isn't told.
export const blockUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args): Promise<void> => {
    const user = await requireUser(ctx);
    await requireOtherUser(ctx, user, args.userId);
    await addBlock(ctx, user._id, args.userId);
  },
});

// Remove the signed-in user's own block. If the other person has blocked them
// too, that block stays.
export const unblockUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args): Promise<void> => {
    const user = await requireUser(ctx);
    const block = await getBlock(ctx, user._id, args.userId);
    if (block) await ctx.db.delete(block._id);
  },
});

// People the signed-in user has blocked, newest first. Never includes people
// who blocked them.
export const listBlocked = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const blocks = await ctx.db
      .query("blocks")
      .withIndex("by_blocker_and_blocked", (q) => q.eq("blockerId", user._id))
      .collect();

    const people = await Promise.all(
      blocks.map(async (block) => {
        const person = await ctx.db.get(block.blockedId);
        if (!person) return null;
        const [photo] = await resolvePhotoUrls(ctx, person.photos.slice(0, 1));
        return {
          _id: person._id,
          name: person.name,
          photo: photo ?? null,
          blockedAt: block.createdAt,
        };
      }),
    );
    return people
      .filter((person) => person !== null)
      .sort((a, b) => b.blockedAt - a.blockedAt);
  },
});

// For actions, which can't read the database directly
export const getHiddenUserIdsInternal = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args): Promise<Id<"users">[]> => {
    return [...(await getHiddenUserIds(ctx, args.userId))];
  },
});

// ============================================
// REPORTING
// ============================================

// Report someone, and block them too unless the reporter chose not to. This
// works even if the other person has already blocked the reporter.
export const reportUser = mutation({
  args: {
    userId: v.id("users"),
    reason: reportReason,
    details: v.optional(v.string()),
    alsoBlock: v.boolean(),
  },
  handler: async (ctx, args): Promise<void> => {
    const user = await requireUser(ctx);
    const reported = await requireOtherUser(ctx, user, args.userId);

    await ctx.db.insert("reports", {
      reporterId: user._id,
      reportedId: reported._id,
      reason: args.reason,
      details: validReportDetails(args.reason, args.details),
      // Kept as it was, because the person can edit their profile afterwards
      profile: {
        name: reported.name,
        age: reported.age,
        bio: reported.bio,
        photos: reported.photos,
      },
      status: "open",
      createdAt: Date.now(),
    });

    if (args.alsoBlock) await addBlock(ctx, user._id, reported._id);
  },
});

// ============================================
// REVIEWING REPORTS
// Internal, so only someone with access to the Convex project can run these.
// The README shows how.
// ============================================

// Open reports: possible under-18s first, then oldest first
export const listOpenReports = internalQuery({
  args: {},
  handler: async (ctx) => {
    const reports = await ctx.db
      .query("reports")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .collect();
    const urgent = (report: Doc<"reports">) => report.reason === "underage";
    reports.sort(
      (a, b) =>
        Number(urgent(b)) - Number(urgent(a)) || a.createdAt - b.createdAt,
    );

    return await Promise.all(
      reports.map(async (report) => {
        const reporter = await ctx.db.get(report.reporterId);
        const reported = await ctx.db.get(report.reportedId);
        const aboutSamePerson = await ctx.db
          .query("reports")
          .withIndex("by_reported", (q) => q.eq("reportedId", report.reportedId))
          .collect();

        return {
          reportId: report._id,
          reportedAt: new Date(report.createdAt).toISOString(),
          reason: report.reason,
          details: report.details ?? null,
          reported: {
            userId: report.reportedId,
            ...report.profile,
            photos: await resolvePhotoUrls(ctx, report.profile.photos),
            // How many different people have ever reported them
            reportedBy: new Set(aboutSamePerson.map((r) => r.reporterId)).size,
            isSuspended: !!reported?.suspension,
          },
          reporter: {
            userId: report.reporterId,
            name: reporter?.name ?? "(deleted)",
          },
          chat: await getChat(ctx, report),
        };
      }),
    );
  },
});

/** The latest messages between the two people, oldest first. */
async function getChat(
  ctx: Parameters<typeof getAllMatchesForUser>[0],
  report: Doc<"reports">,
) {
  const matches = await getAllMatchesForUser(ctx, report.reporterId);
  const match = matches.find(
    (m) => getOtherUserId(m, report.reporterId) === report.reportedId,
  );
  if (!match) return [];

  const messages = await ctx.db
    .query("messages")
    .withIndex("by_match_and_time", (q) => q.eq("matchId", match._id))
    .order("desc")
    .take(CHAT_MESSAGES_IN_REPORT);
  return messages.reverse().map((message) => ({
    from: message.senderId === report.reportedId ? "reported" : "reporter",
    at: new Date(message.createdAt).toISOString(),
    content: message.content,
  }));
}

// Close a report, with a note about what was decided
export const closeReport = internalMutation({
  args: { reportId: v.id("reports"), note: v.string() },
  handler: async (ctx, args): Promise<void> => {
    const report = await ctx.db.get(args.reportId);
    if (!report) throw new ConvexError("There's no report with that ID");
    await markReportClosed(ctx, args.reportId, args.note);
  },
});

async function markReportClosed(
  ctx: MutationCtx,
  reportId: Id<"reports">,
  note: string,
): Promise<void> {
  await ctx.db.patch(reportId, {
    status: "closed",
    reviewNote: note,
    reviewedAt: Date.now(),
  });
}

// ============================================
// SUSPENDING ACCOUNTS
// Internal, like the report commands above.
// ============================================

// Suspend someone: they can't use the app, and nobody else can see them. They
// are told the reason, but not the note. This also closes the open reports about
// them, with the same note. Run it again to change the reason or note.
export const suspendUser = internalMutation({
  args: { userId: v.id("users"), reason: reportReason, note: v.string() },
  handler: async (
    ctx,
    args,
  ): Promise<{ name: string; reportsClosed: number }> => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new ConvexError("There's no account with that ID");

    await ctx.db.patch(user._id, {
      suspension: {
        reason: args.reason,
        note: args.note,
        suspendedAt: user.suspension?.suspendedAt ?? Date.now(),
      },
    });

    const reports = await ctx.db
      .query("reports")
      .withIndex("by_reported", (q) => q.eq("reportedId", user._id))
      .collect();
    const open = reports.filter((report) => report.status === "open");
    for (const report of open) {
      await markReportClosed(ctx, report._id, args.note);
    }
    return { name: user.name, reportsClosed: open.length };
  },
});

// Lift a suspension. Their profile, matches and chats come back as they were.
export const unsuspendUser = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args): Promise<{ name: string }> => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new ConvexError("There's no account with that ID");
    await ctx.db.patch(user._id, { suspension: undefined });
    return { name: user.name };
  },
});

// Suspended accounts, newest first
export const listSuspended = internalQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db
      .query("users")
      .withIndex("by_suspendedAt", (q) => q.gt("suspension.suspendedAt", 0))
      .order("desc")
      .collect();
    return users.map((user) => ({
      userId: user._id,
      name: user.name,
      reason: user.suspension?.reason,
      note: user.suspension?.note,
      suspendedAt: new Date(user.suspension?.suspendedAt ?? 0).toISOString(),
    }));
  },
});
