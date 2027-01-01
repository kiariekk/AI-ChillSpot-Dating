/**
 * Demo conversations for seeding matches.
 * Each entry becomes one match between the target user and a demo user.
 * Lines are generic enough to fit any demo profile. Times are minutes before seeding.
 */

export interface DemoMessage {
  from: "demo" | "target";
  content: string;
  minutesAgo: number;
  unread?: boolean; // Only meaningful on messages from the demo user
}

export interface DemoConversation {
  matchedMinutesAgo: number;
  messages: DemoMessage[];
}

const HOUR = 60;
const DAY = 24 * HOUR;

export const demoConversations: DemoConversation[] = [
  // Active chat with unread messages
  {
    matchedMinutesAgo: 2 * DAY,
    messages: [
      { from: "demo", content: "Hey! Your profile made me smile 😊", minutesAgo: 2 * DAY - 20 },
      { from: "target", content: "Haha thank you! How's your week going?", minutesAgo: 2 * DAY - 45 },
      { from: "demo", content: "Busy, but surviving. Traffic on Waiyaki Way is testing my patience", minutesAgo: DAY + 5 * HOUR },
      { from: "target", content: "Same here, I now plan my whole day around it 😂", minutesAgo: DAY + 4 * HOUR },
      { from: "demo", content: "So what do you do when you finally get a free weekend?", minutesAgo: 3 * HOUR },
      { from: "target", content: "Good music, good food and a movie. You?", minutesAgo: 2 * HOUR },
      { from: "demo", content: "A morning walk in Karura, then brunch somewhere in Westlands", minutesAgo: 14, unread: true },
      { from: "demo", content: "You should join me this Saturday?", minutesAgo: 12, unread: true },
    ],
  },
  // Date being planned, last word from the target user
  {
    matchedMinutesAgo: 5 * DAY,
    messages: [
      { from: "target", content: "Hi! Best coffee in Nairobi, go 👀", minutesAgo: 5 * DAY - 30 },
      { from: "demo", content: "Straight to the serious questions, I like it", minutesAgo: 5 * DAY - 50 },
      { from: "demo", content: "There's a little spot in Kilimani I keep going back to", minutesAgo: 5 * DAY - 52 },
      { from: "target", content: "I'll need to verify that in person", minutesAgo: 4 * DAY },
      { from: "demo", content: "Fair enough. Thursday after work?", minutesAgo: DAY + 2 * HOUR },
      { from: "target", content: "Thursday works! 6pm?", minutesAgo: 20 * HOUR },
    ],
  },
  // Short new conversation, unread opener
  {
    matchedMinutesAgo: 6 * HOUR,
    messages: [
      { from: "demo", content: "Okay, important question: nyama choma or pizza?", minutesAgo: 5 * HOUR, unread: true },
    ],
  },
  // Older chat, fully read
  {
    matchedMinutesAgo: 9 * DAY,
    messages: [
      { from: "demo", content: "Hi there! Have you travelled anywhere fun lately?", minutesAgo: 9 * DAY - 60 },
      { from: "target", content: "Took the SGR down to Mombasa last month, loved it", minutesAgo: 8 * DAY },
      { from: "demo", content: "Jealous! I've been meaning to do a Diani trip for ages", minutesAgo: 8 * DAY - 90 },
      { from: "target", content: "Do it, the beach is worth the trip", minutesAgo: 7 * DAY },
      { from: "demo", content: "Alright, you've convinced me. Send me your recommendations!", minutesAgo: 6 * DAY },
    ],
  },
  // Brand new match with no messages yet
  { matchedMinutesAgo: 30, messages: [] },
];
