/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";
import schema from "./schema";

// No real (paid) AI calls in tests
const openai = vi.hoisted(() => ({
  generateEmbedding: vi.fn(async () => new Array(1536).fill(0.1)),
  generateChatCompletion: vi.fn(async () => "You both love hiking."),
}));
vi.mock("./lib/openai", () => openai);

const modules = import.meta.glob(["./**/*.ts", "!./**/*.test.ts"]);

// Exact spot in Kilimani, Nairobi. Saved rows from before this change look like this.
const EXACT = { latitude: -1.2923456, longitude: 36.7871234 };
const YEAR = 365.25 * 24 * 60 * 60 * 1000;
const PRIVATE_FIELDS = [
  "clerkId",
  "embedding",
  "location",
  "latitude",
  "longitude",
  "dateOfBirth",
  "maxDistance",
];

type NewUser = Omit<Doc<"users">, "_id" | "_creationTime">;

function person(clerkId: string, changes: Partial<NewUser> = {}): NewUser {
  return {
    clerkId,
    name: clerkId,
    dateOfBirth: Date.now() - 28 * YEAR,
    age: 28,
    gender: "woman",
    bio: "I like hiking and long coffees.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 21, max: 40 },
    interests: ["Hiking", "Coffee", "Music"],
    photos: ["https://example.com/demo.jpg"],
    embedding: new Array(1536).fill(0.1),
    location: EXACT,
    createdAt: 0,
    updatedAt: 0,
    ...changes,
  };
}

function newProfile(changes: Record<string, unknown> = {}) {
  return {
    name: "Zawadi",
    dateOfBirth: Date.now() - 25 * YEAR,
    gender: "woman",
    bio: "New here, say hi to me.",
    lookingFor: ["man"],
    ageRange: { min: 21, max: 35 },
    interests: ["Music", "Art", "Travel"],
    photos: [] as string[],
    location: EXACT,
    ...changes,
  };
}

/** Amina and Brian are matched and chatting. Eve is signed in, but a stranger. */
async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const amina = await ctx.db.insert("users", person("amina"));
    const brian = await ctx.db.insert(
      "users",
      person("brian", { gender: "man" }),
    );
    const eve = await ctx.db.insert("users", person("eve"));
    const match = await ctx.db.insert("matches", {
      user1Id: amina,
      user2Id: brian,
      matchedAt: 1,
    });
    await ctx.db.insert("messages", {
      matchId: match,
      senderId: brian,
      content: "a private message",
      createdAt: 2,
      read: false,
    });
    await ctx.db.insert("swipes", {
      swiperId: eve,
      swipedId: amina,
      action: "like",
      createdAt: 3,
    });
    const photo = await ctx.storage.store(new Blob(["photo"]));
    return { amina, brian, eve, match, photo };
  });
  const as = (clerkId: string) => t.withIdentity({ subject: clerkId });
  return { t, ids, as, amina: as("amina"), brian: as("brian"), eve: as("eve") };
}

type Ids = Awaited<ReturnType<typeof setup>>["ids"];

// Arguments for every public function. The first test fails if one is missing,
// so a new function can't be added without checking that it needs sign-in.
const publicFunctions: Record<string, (ids: Ids) => Record<string, unknown>> = {
  "files:generateUploadUrl": () => ({}),
  "files:getUrl": (ids) => ({ storageId: ids.photo }),
  "matches:actOnDailyPick": (ids) => ({
    pickedUserId: ids.brian,
    action: "like",
  }),
  "matches:checkMatch": (ids) => ({ otherUserId: ids.brian }),
  "matches:generateDailyPicks": () => ({}),
  "matches:generateMatchExplanation": (ids) => ({ matchId: ids.match }),
  "matches:getDailyPicks": () => ({}),
  "matches:getMatches": () => ({}),
  "matches:getMatchWithUsers": (ids) => ({ matchId: ids.match }),
  "messages:getMatchesWithLastMessage": () => ({}),
  "messages:getMessages": (ids) => ({ matchId: ids.match }),
  "messages:getUnreadCount": () => ({}),
  "messages:markAsRead": (ids) => ({ matchId: ids.match }),
  "messages:sendMessage": (ids) => ({ matchId: ids.match, content: "hi" }),
  "safety:blockUser": (ids) => ({ userId: ids.brian }),
  "safety:listBlocked": () => ({}),
  "safety:reportUser": (ids) => ({
    userId: ids.brian,
    reason: "scam",
    alsoBlock: true,
  }),
  "safety:unblockUser": (ids) => ({ userId: ids.brian }),
  "swipes:createSwipe": (ids) => ({ swipedId: ids.brian, action: "like" }),
  "swipes:getLikesReceived": () => ({}),
  "swipes:getSwipeFeed": () => ({}),
  "users:createProfileWithEmbedding": () => newProfile(),
  "users:get": (ids) => ({ id: ids.brian }),
  "users:getCurrent": () => ({}),
  "users:getCurrentRaw": () => ({}),
  "users:updateProfile": () => ({ bio: "changed" }),
};

interface RegisteredFunction {
  isPublic?: boolean;
  isQuery?: boolean;
  isMutation?: boolean;
  isAction?: boolean;
}

async function findPublicFunctions() {
  const found: { name: string; kind: "query" | "mutation" | "action" }[] = [];
  for (const [path, load] of Object.entries(modules)) {
    if (path.includes("_generated")) continue;
    const exports = (await load()) as Record<string, RegisteredFunction>;
    for (const [name, fn] of Object.entries(exports)) {
      if (!fn?.isPublic) continue;
      const kind = fn.isQuery ? "query" : fn.isMutation ? "mutation" : "action";
      found.push({ name: `${path.slice(2, -3)}:${name}`, kind });
    }
  }
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

/** Every key used anywhere inside a response. */
function keysIn(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => keysIn(item, keys));
  else if (value && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      keys.add(key);
      keysIn(inner, keys);
    }
  }
  return keys;
}

function expectNothingPrivate(response: unknown) {
  expect(PRIVATE_FIELDS.filter((key) => keysIn(response).has(key))).toEqual([]);
}

beforeEach(() => {
  openai.generateEmbedding.mockClear();
  openai.generateChatCompletion.mockClear();
});

describe("signed out", () => {
  test("every public function refuses", async () => {
    const { t, ids } = await setup();
    const found = await findPublicFunctions();
    expect(found.map((fn) => fn.name).sort()).toEqual(
      Object.keys(publicFunctions).sort(),
    );

    for (const { name, kind } of found) {
      const args = publicFunctions[name](ids);
      const call = (t[kind] as any)(name, args);
      await expect(call, name).rejects.toThrow("Please sign in first");
    }
    expect(openai.generateEmbedding).not.toHaveBeenCalled();
    expect(openai.generateChatCompletion).not.toHaveBeenCalled();
  });

  test("seed and clear commands can't be reached from the internet", async () => {
    const found = await findPublicFunctions();
    expect(found.filter((fn) => fn.name.startsWith("seed:"))).toEqual([]);
  });
});

describe("a signed-in stranger", () => {
  test("can't read someone else's chat", async () => {
    const { ids, eve } = await setup();
    const matchId = ids.match;
    expect(await eve.query(api.messages.getMessages, { matchId })).toBeNull();
    expect(
      await eve.query(api.matches.getMatchWithUsers, { matchId }),
    ).toBeNull();
    expect(
      await eve.query(api.messages.getMatchesWithLastMessage, {}),
    ).toEqual([]);
    expect(
      await eve.query(api.matches.checkMatch, { otherUserId: ids.brian }),
    ).toBeNull();
  });

  test("can't write in it, mark it read, or pay for AI on it", async () => {
    const { t, ids, eve } = await setup();
    const matchId = ids.match;
    await expect(
      eve.mutation(api.messages.sendMessage, { matchId, content: "hi" }),
    ).rejects.toThrow("This chat isn't available");
    await expect(
      eve.mutation(api.messages.markAsRead, { matchId }),
    ).rejects.toThrow("This chat isn't available");
    await expect(
      eve.action(api.matches.generateMatchExplanation, { matchId }),
    ).rejects.toThrow("This match isn't available");

    const messages = await t.run((ctx) => ctx.db.query("messages").collect());
    expect(messages).toHaveLength(1);
    expect(messages[0].read).toBe(false);
    expect(openai.generateChatCompletion).not.toHaveBeenCalled();
  });

  test("can't act as another user by sending their ID", async () => {
    const { ids, eve } = await setup();
    const asBrian = { senderId: ids.brian, userId: ids.brian };
    await expect(
      eve.mutation(api.messages.sendMessage, {
        matchId: ids.match,
        content: "hi",
        ...asBrian,
      } as never),
    ).rejects.toThrow();
    await expect(
      eve.mutation(api.swipes.createSwipe, {
        swiperId: ids.brian,
        swipedId: ids.amina,
        action: "like",
      } as never),
    ).rejects.toThrow();
    await expect(
      eve.mutation(api.users.updateProfile, {
        id: ids.brian,
        bio: "hacked",
      } as never),
    ).rejects.toThrow();
  });
});

describe("private details", () => {
  test("never appear in anything about other people", async () => {
    const { t, ids, amina } = await setup();
    await t.run(async (ctx) => {
      await ctx.db.insert("dailyPicks", {
        userId: ids.amina,
        picks: [
          {
            pickedUserId: ids.eve,
            score: 0.9,
            aiExplanation: "",
            sharedInterests: [],
            status: "pending",
          },
        ],
        generatedAt: 0,
        expiresAt: Date.now() + 60_000,
      });
    });

    const responses = {
      get: await amina.query(api.users.get, { id: ids.brian }),
      feed: await amina.query(api.swipes.getSwipeFeed, {}),
      likes: await amina.query(api.swipes.getLikesReceived, {}),
      matches: await amina.query(api.matches.getMatches, {}),
      match: await amina.query(api.matches.getMatchWithUsers, {
        matchId: ids.match,
      }),
      picks: await amina.query(api.matches.getDailyPicks, {}),
      chats: await amina.query(api.messages.getMatchesWithLastMessage, {}),
    };
    for (const response of Object.values(responses)) {
      expect(keysIn(response).has("name")).toBe(true); // not an empty result
      expectNothingPrivate(response);
    }
  });

  test("your own profile leaves out your Clerk ID and AI data", async () => {
    const { amina } = await setup();
    for (const own of [
      await amina.query(api.users.getCurrent, {}),
      await amina.query(api.users.getCurrentRaw, {}),
    ]) {
      expect(own?.name).toBe("amina");
      expect(own).not.toHaveProperty("clerkId");
      expect(own).not.toHaveProperty("embedding");
    }
  });
});

describe("location", () => {
  test("is rounded to about 1 km before it is saved", async () => {
    const { t, as, amina, ids } = await setup();
    await amina.mutation(api.users.updateProfile, { location: EXACT });
    const zawadi = await as("zawadi").action(
      api.users.createProfileWithEmbedding,
      newProfile(),
    );
    const saved = await t.run(async (ctx) => [
      (await ctx.db.get(ids.amina))?.location,
      (await ctx.db.get(zawadi))?.location,
    ]);
    expect(saved).toEqual([
      { latitude: -1.29, longitude: 36.79 },
      { latitude: -1.29, longitude: 36.79 },
    ]);
  });

  test("can't be narrowed down by moving around with a tiny radius", async () => {
    const { t, ids, amina } = await setup();
    // Brian moves about 600 m without leaving his grid square
    const seen = [];
    for (const latitude of [-1.2949, -1.2895]) {
      await t.run((ctx) =>
        ctx.db.patch(ids.brian, { location: { latitude, longitude: 36.79 } }),
      );
      for (const maxDistance of [0.0001, 0.3, 5]) {
        await amina.mutation(api.users.updateProfile, { maxDistance });
        const feed = await amina.query(api.swipes.getSwipeFeed, {});
        seen.push(feed.find((user) => user._id === ids.brian)?.distance);
      }
    }
    expect(seen).toEqual([0, 0, 0, 0, 0, 0]);
  });

  test("distance is in whole miles, or null when unknown", async () => {
    const { t, ids, amina } = await setup();
    await t.run(async (ctx) => {
      await ctx.db.patch(ids.brian, {
        location: { latitude: -1.3923, longitude: 36.7871 },
      });
      await ctx.db.patch(ids.eve, { location: undefined });
    });
    const feed = await amina.query(api.swipes.getSwipeFeed, {});
    expect(feed.find((user) => user._id === ids.brian)?.distance).toBe(7);
    expect(feed.find((user) => user._id === ids.eve)?.distance).toBeNull();
  });
});

describe("profiles", () => {
  test("updating only changes your own", async () => {
    const { t, ids, eve } = await setup();
    await eve.mutation(api.users.updateProfile, { name: "Evelyn" });
    const names = await t.run(async (ctx) => [
      (await ctx.db.get(ids.eve))?.name,
      (await ctx.db.get(ids.brian))?.name,
    ]);
    expect(names).toEqual(["Evelyn", "brian"]);
  });

  test("one account gets one profile, even if sent twice", async () => {
    const { t, as } = await setup();
    const zawadi = as("zawadi");
    const first = await zawadi.action(
      api.users.createProfileWithEmbedding,
      newProfile(),
    );
    const second = await zawadi.action(
      api.users.createProfileWithEmbedding,
      newProfile({ name: "Someone else" }),
    );
    expect(second).toBe(first);
    expect(openai.generateEmbedding).toHaveBeenCalledTimes(1);
    const saved = await t.run((ctx) => ctx.db.get(first));
    expect(saved?.clerkId).toBe("zawadi");
    expect(saved?.name).toBe("Zawadi");
  });

  test("under 18s are refused, before paying for AI", async () => {
    const { as, amina } = await setup();
    const dateOfBirth = Date.now() - 17 * YEAR;
    await expect(
      as("young").action(
        api.users.createProfileWithEmbedding,
        newProfile({ dateOfBirth }),
      ),
    ).rejects.toThrow("18 or older");
    await expect(
      amina.mutation(api.users.updateProfile, { dateOfBirth }),
    ).rejects.toThrow("18 or older");
    expect(openai.generateEmbedding).not.toHaveBeenCalled();
  });

  test("photos must be uploaded files, and existing ones can stay", async () => {
    const { ids, amina } = await setup();
    const existing = "https://example.com/demo.jpg";
    await amina.mutation(api.users.updateProfile, {
      photos: [existing, ids.photo],
    });
    await expect(
      amina.mutation(api.users.updateProfile, {
        photos: ["https://evil.example/track.png"],
      }),
    ).rejects.toThrow("upload that photo again");
  });
});

describe("daily picks", () => {
  test("are made once a day, and only your own can be acted on", async () => {
    const { ids, amina, eve } = await setup();
    await amina.action(api.matches.generateDailyPicks, {});
    const calls = openai.generateChatCompletion.mock.calls.length;
    expect(calls).toBeGreaterThan(0);
    await amina.action(api.matches.generateDailyPicks, {});
    expect(openai.generateChatCompletion).toHaveBeenCalledTimes(calls);

    await expect(
      eve.action(api.matches.actOnDailyPick, {
        pickedUserId: ids.brian,
        action: "like",
      }),
    ).rejects.toThrow("isn't available any more");
  });
});

/** Brian also likes Amina, and each has the other in today's picks. */
async function setupBlocking() {
  const base = await setup();
  const { t, ids } = base;
  await t.run(async (ctx) => {
    await ctx.db.insert("swipes", {
      swiperId: ids.brian,
      swipedId: ids.amina,
      action: "like",
      createdAt: 4,
    });
    for (const [userId, pickedUserId] of [
      [ids.amina, ids.brian],
      [ids.brian, ids.amina],
    ]) {
      await ctx.db.insert("dailyPicks", {
        userId,
        picks: [
          {
            pickedUserId,
            score: 0.9,
            aiExplanation: "",
            sharedInterests: [],
            status: "pending",
          },
        ],
        generatedAt: 0,
        expiresAt: Date.now() + 60_000,
      });
    }
  });

  const forgetSwipesAndPicks = () =>
    t.run(async (ctx) => {
      for (const swipe of await ctx.db.query("swipes").collect()) {
        await ctx.db.delete(swipe._id);
      }
      for (const picks of await ctx.db.query("dailyPicks").collect()) {
        await ctx.db.delete(picks._id);
      }
    });

  /** Every place in the app where one person can see another. */
  const placesWhereSeen = async (
    viewer: typeof base.amina,
    otherUserId: Id<"users">,
  ) => {
    const matchId = ids.match;
    const has = (people: ({ _id: Id<"users"> } | null)[]) =>
      people.some((person) => person?._id === otherUserId);
    const picks = await viewer.query(api.matches.getDailyPicks, {});
    const seen = {
      profile: !!(await viewer.query(api.users.get, { id: otherUserId })),
      discover: has(await viewer.query(api.swipes.getSwipeFeed, {})),
      likes: has(await viewer.query(api.swipes.getLikesReceived, {})),
      picks: has((picks?.picks ?? []).map((pick) => pick.user)),
      matches: has(
        (await viewer.query(api.matches.getMatches, {})).map(
          (match) => match.otherUser,
        ),
      ),
      chats: has(
        (await viewer.query(api.messages.getMatchesWithLastMessage, {})).map(
          (match) => match.otherUser,
        ),
      ),
      match: !!(await viewer.query(api.matches.checkMatch, { otherUserId })),
      chat: !!(await viewer.query(api.matches.getMatchWithUsers, { matchId })),
      messages: !!(await viewer.query(api.messages.getMessages, { matchId })),
      unread: (await viewer.query(api.messages.getUnreadCount, {})) > 0,
    };
    return Object.entries(seen)
      .filter(([, isSeen]) => isSeen)
      .map(([place]) => place);
  };
  return { ...base, placesWhereSeen, forgetSwipesAndPicks };
}

describe("blocking", () => {
  test("hides both people from each other everywhere", async () => {
    const { ids, amina, brian, placesWhereSeen } = await setupBlocking();
    const everywhere = [
      "profile",
      "discover",
      "likes",
      "picks",
      "matches",
      "chats",
      "match",
      "chat",
      "messages",
      "unread",
    ];
    expect(await placesWhereSeen(amina, ids.brian)).toEqual(everywhere);
    // Brian has already liked Amina, she hasn't liked him, and he has read it all
    const notForBrian = ["discover", "likes", "unread"];
    const forBrian = everywhere.filter((p) => !notForBrian.includes(p));
    expect(await placesWhereSeen(brian, ids.amina)).toEqual(forBrian);

    await amina.mutation(api.safety.blockUser, { userId: ids.brian });
    expect(await placesWhereSeen(amina, ids.brian)).toEqual([]);
    expect(await placesWhereSeen(brian, ids.amina)).toEqual([]);

    // Other people aren't affected
    expect(await placesWhereSeen(amina, ids.eve)).toContain("discover");
  });

  test("stops messages, likes, picks and paid AI, both ways", async () => {
    const { t, ids, amina, brian, placesWhereSeen, forgetSwipesAndPicks } =
      await setupBlocking();
    // Start with no likes, so a new one isn't ignored for being a repeat
    await t.run(async (ctx) => {
      for (const swipe of await ctx.db.query("swipes").collect()) {
        await ctx.db.delete(swipe._id);
      }
    });
    expect(await placesWhereSeen(brian, ids.amina)).toContain("discover");
    await amina.mutation(api.safety.blockUser, { userId: ids.brian });

    const matchId = ids.match;
    for (const [viewer, otherId] of [
      [amina, ids.brian],
      [brian, ids.amina],
    ] as const) {
      await expect(
        viewer.mutation(api.messages.sendMessage, { matchId, content: "hi" }),
      ).rejects.toThrow("This chat isn't available");
      await expect(
        viewer.mutation(api.messages.markAsRead, { matchId }),
      ).rejects.toThrow("This chat isn't available");
      await expect(
        viewer.action(api.matches.generateMatchExplanation, { matchId }),
      ).rejects.toThrow("This match isn't available");
      await expect(
        viewer.action(api.matches.actOnDailyPick, {
          pickedUserId: otherId,
          action: "like",
        }),
      ).rejects.toThrow("isn't available");
      await expect(
        viewer.mutation(api.swipes.createSwipe, {
          swipedId: otherId,
          action: "like",
        }),
      ).rejects.toThrow("isn't available");
      expect(await placesWhereSeen(viewer, otherId)).toEqual([]);
    }

    // New picks leave out the blocked person, whichever side asks
    await forgetSwipesAndPicks();
    await amina.action(api.matches.generateDailyPicks, {});
    await brian.action(api.matches.generateDailyPicks, {});
    const picked = await t.run(async (ctx) =>
      (await ctx.db.query("dailyPicks").collect()).map((picks) =>
        picks.picks.map((pick) => pick.pickedUserId),
      ),
    );
    expect(picked).toEqual([[ids.eve], [ids.eve]]);
  });

  test("can only be undone by the person who blocked", async () => {
    const { ids, amina, brian, placesWhereSeen } = await setupBlocking();
    await amina.mutation(api.safety.blockUser, { userId: ids.brian });
    await brian.mutation(api.safety.unblockUser, { userId: ids.amina });
    expect(await placesWhereSeen(brian, ids.amina)).toEqual([]);

    // When both have blocked, both have to undo it
    await brian.mutation(api.safety.blockUser, { userId: ids.amina });
    await amina.mutation(api.safety.unblockUser, { userId: ids.brian });
    expect(await placesWhereSeen(amina, ids.brian)).toEqual([]);

    await brian.mutation(api.safety.unblockUser, { userId: ids.amina });
    expect(await placesWhereSeen(amina, ids.brian)).toHaveLength(10);
    const messages = await amina.query(api.messages.getMessages, {
      matchId: ids.match,
    });
    expect(messages?.map((m) => m.content)).toEqual(["a private message"]);
  });

  test("your list shows only people you blocked, once each", async () => {
    const { ids, amina, brian } = await setupBlocking();
    await amina.mutation(api.safety.blockUser, { userId: ids.brian });
    await amina.mutation(api.safety.blockUser, { userId: ids.brian });

    const blocked = await amina.query(api.safety.listBlocked, {});
    expect(blocked.map((person) => person.name)).toEqual(["brian"]);
    expectNothingPrivate(blocked);
    // Brian can't find out that he was blocked
    expect(await brian.query(api.safety.listBlocked, {})).toEqual([]);

    await amina.mutation(api.safety.unblockUser, { userId: ids.brian });
    expect(await amina.query(api.safety.listBlocked, {})).toEqual([]);
    await expect(
      amina.mutation(api.safety.blockUser, { userId: ids.amina }),
    ).rejects.toThrow("isn't available");
  });
});

describe("reporting", () => {
  test("blocks too, unless the reporter chose not to", async () => {
    const { ids, amina, placesWhereSeen } = await setupBlocking();
    const report = { userId: ids.brian, reason: "scam" as const };
    await amina.mutation(api.safety.reportUser, { ...report, alsoBlock: false });
    expect(await placesWhereSeen(amina, ids.brian)).toContain("chat");
    await amina.mutation(api.safety.reportUser, { ...report, alsoBlock: true });
    expect(await placesWhereSeen(amina, ids.brian)).toEqual([]);
  });

  test("keeps the profile and chat as evidence, even after a block", async () => {
    const { t, ids, amina, brian } = await setupBlocking();
    await brian.mutation(api.safety.blockUser, { userId: ids.amina });
    await amina.mutation(api.safety.reportUser, {
      userId: ids.brian,
      reason: "fake",
      details: "  Photos are from a magazine  ",
      alsoBlock: true,
    });
    await brian.mutation(api.users.updateProfile, { name: "Innocent" });

    const [report] = await t.query(internal.safety.listOpenReports, {});
    expect(report).toMatchObject({
      reason: "fake",
      details: "Photos are from a magazine",
      reported: { userId: ids.brian, name: "brian", reportedBy: 1 },
      reporter: { userId: ids.amina, name: "amina" },
      chat: [{ from: "reported", content: "a private message" }],
    });
  });

  test("needs details for 'something else', and not too many", async () => {
    const { ids, amina } = await setup();
    const report = { userId: ids.brian, alsoBlock: true };
    const send = (reason: "other" | "scam", details?: string) =>
      amina.mutation(api.safety.reportUser, { ...report, reason, details });
    await expect(send("other")).rejects.toThrow("tell us what happened");
    await expect(send("other", "   ")).rejects.toThrow("tell us what happened");
    await expect(send("scam", "a".repeat(1001))).rejects.toThrow("shorten");
    await expect(
      amina.mutation(api.safety.reportUser, {
        userId: ids.amina,
        reason: "scam",
        alsoBlock: false,
      }),
    ).rejects.toThrow("isn't available");
    // A refused report doesn't block anyone
    expect(await amina.query(api.safety.listBlocked, {})).toEqual([]);
  });

  test("open reports list possible under-18s first, until closed", async () => {
    const { t, ids, amina, eve } = await setup();
    const about = { userId: ids.brian, alsoBlock: false };
    await amina.mutation(api.safety.reportUser, { ...about, reason: "scam" });
    await amina.mutation(api.safety.reportUser, { ...about, reason: "fake" });
    await eve.mutation(api.safety.reportUser, { ...about, reason: "underage" });

    const open = await t.query(internal.safety.listOpenReports, {});
    expect(open.map((r) => r.reason)).toEqual(["underage", "scam", "fake"]);
    expect(open[0].reported.reportedBy).toBe(2); // people, not reports
    expect(open[0].chat).toEqual([]); // Eve never chatted with Brian

    await t.mutation(internal.safety.closeReport, {
      reportId: open[0].reportId,
      note: "Checked, account removed",
    });
    const left = await t.query(internal.safety.listOpenReports, {});
    expect(left.map((r) => r.reason)).toEqual(["scam", "fake"]);
  });
});

describe("suspending an account", () => {
  const because = { reason: "scam" as const, note: "Amina sent screenshots" };

  test("hides them from everyone, and undoing it brings all back", async () => {
    const { t, ids, amina, placesWhereSeen } = await setupBlocking();
    const suspended = { userId: ids.brian };
    expect(await placesWhereSeen(amina, ids.brian)).toHaveLength(10);

    await t.mutation(internal.safety.suspendUser, { ...suspended, ...because });
    expect(await placesWhereSeen(amina, ids.brian)).toEqual([]);
    expect(await placesWhereSeen(amina, ids.eve)).toContain("discover");

    await t.mutation(internal.safety.unsuspendUser, suspended);
    expect(await placesWhereSeen(amina, ids.brian)).toHaveLength(10);
  });

  test("other people can't like, message or be matched with them", async () => {
    const { t, ids, amina, placesWhereSeen, forgetSwipesAndPicks } =
      await setupBlocking();
    const matchId = ids.match;
    await t.mutation(internal.safety.suspendUser, {
      userId: ids.brian,
      ...because,
    });
    await expect(
      amina.mutation(api.messages.sendMessage, { matchId, content: "hi" }),
    ).rejects.toThrow("This chat isn't available");
    await expect(
      amina.action(api.matches.actOnDailyPick, {
        pickedUserId: ids.brian,
        action: "like",
      }),
    ).rejects.toThrow("isn't available");
    await expect(
      amina.mutation(api.swipes.createSwipe, {
        swipedId: ids.brian,
        action: "like",
      }),
    ).rejects.toThrow("isn't available");

    await forgetSwipesAndPicks();
    expect(await placesWhereSeen(amina, ids.brian)).toEqual([]);
    await amina.action(api.matches.generateDailyPicks, {});
    const picks = await amina.query(api.matches.getDailyPicks, {});
    expect(picks?.picks.map((pick) => pick.pickedUserId)).toEqual([ids.eve]);
    const saved = await t.run((ctx) => ctx.db.query("dailyPicks").collect());
    expect(saved[0].picks).toHaveLength(1); // not paid for, then hidden
  });

  test("they can only see their own profile, whatever they call", async () => {
    const { t, ids, brian } = await setup();
    // The same list as the signed-out test, so new functions are covered too
    const allowed = [
      "users:getCurrent",
      "users:getCurrentRaw",
      "users:createProfileWithEmbedding", // returns their existing profile's ID
    ];
    await t.mutation(internal.safety.suspendUser, {
      userId: ids.brian,
      ...because,
    });
    for (const { name, kind } of await findPublicFunctions()) {
      const call = (brian[kind] as any)(name, publicFunctions[name](ids));
      if (allowed.includes(name)) await call;
      else await expect(call, name).rejects.toThrow("account is suspended");
    }
    expect(openai.generateEmbedding).not.toHaveBeenCalled();
    expect(openai.generateChatCompletion).not.toHaveBeenCalled();
    const users = await t.run((ctx) => ctx.db.query("users").collect());
    expect(users).toHaveLength(3); // no second profile
  });

  test("they're told the reason, but never the note", async () => {
    const { t, ids, brian } = await setup();
    const own = () =>
      Promise.all([
        brian.query(api.users.getCurrent, {}),
        brian.query(api.users.getCurrentRaw, {}),
      ]);
    for (const profile of await own()) expect(profile?.suspension).toBeNull();
    await t.mutation(internal.safety.suspendUser, {
      userId: ids.brian,
      ...because,
    });
    for (const profile of await own()) {
      expect(profile?.suspension).toEqual({ reason: "scam" });
      expect(JSON.stringify(profile)).not.toContain("Amina");
    }
  });

  test("closes the open reports about them, and nobody else's", async () => {
    const { t, ids, amina, brian, eve } = await setup();
    const scam = { reason: "scam" as const, alsoBlock: false };
    await amina.mutation(api.safety.reportUser, { userId: ids.brian, ...scam });
    await eve.mutation(api.safety.reportUser, { userId: ids.brian, ...scam });
    await brian.mutation(api.safety.reportUser, { userId: ids.eve, ...scam });

    const result = await t.mutation(internal.safety.suspendUser, {
      userId: ids.brian,
      ...because,
    });
    expect(result).toEqual({ name: "brian", reportsClosed: 2 });
    const open = await t.query(internal.safety.listOpenReports, {});
    expect(open.map((report) => report.reported.name)).toEqual(["eve"]);

    // A report that was already being written still arrives
    await eve.mutation(api.safety.reportUser, { userId: ids.brian, ...scam });
    const later = await t.query(internal.safety.listOpenReports, {});
    expect(
      later.map(({ reported }) => [reported.name, reported.isSuspended]),
    ).toEqual([
      ["eve", false],
      ["brian", true],
    ]);
  });

  test("the list shows who is suspended now", async () => {
    const { t, ids } = await setup();
    const list = async () =>
      (await t.query(internal.safety.listSuspended, {})).map((person) => [
        person.name,
        person.reason,
      ]);
    expect(await list()).toEqual([]);
    await t.mutation(internal.safety.suspendUser, {
      userId: ids.brian,
      ...because,
    });
    await t.mutation(internal.safety.suspendUser, {
      userId: ids.brian,
      reason: "underage",
      note: "Better reason",
    });
    expect(await list()).toEqual([["brian", "underage"]]);
    await t.mutation(internal.safety.unsuspendUser, { userId: ids.brian });
    expect(await list()).toEqual([]);
  });
});

describe("normal use still works", () => {
  test("like, like back, match, chat, read", async () => {
    const { t, ids, amina, eve } = await setup();
    const result = await amina.mutation(api.swipes.createSwipe, {
      swipedId: ids.eve,
      action: "like",
    });
    expect(result.matched).toBe(true);
    const matchId = result.matchId as Id<"matches">;

    await eve.mutation(api.messages.sendMessage, { matchId, content: "Hey!" });
    expect(await amina.query(api.messages.getUnreadCount, {})).toBe(2);
    await amina.mutation(api.messages.markAsRead, { matchId });
    expect(await amina.query(api.messages.getUnreadCount, {})).toBe(1);

    const messages = await amina.query(api.messages.getMessages, { matchId });
    expect(messages?.map((m) => [m.senderId, m.content, m.read])).toEqual([
      [ids.eve, "Hey!", true],
    ]);
    await expect(
      amina.mutation(api.messages.sendMessage, { matchId, content: "   " }),
    ).rejects.toThrow("Please type a message");
    await expect(
      amina.mutation(api.swipes.createSwipe, {
        swipedId: ids.amina,
        action: "like",
      }),
    ).rejects.toThrow("isn't available");

    const explanation = await amina.action(
      api.matches.generateMatchExplanation,
      { matchId },
    );
    expect(explanation).toBe("You both love hiking.");
    const swipe = await t.query(internal.swipes.getSwipe, {
      swiperId: ids.amina,
      swipedId: ids.eve,
    });
    expect(swipe?.action).toBe("like");
  });
});
