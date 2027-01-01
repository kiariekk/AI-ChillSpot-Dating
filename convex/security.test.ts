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
