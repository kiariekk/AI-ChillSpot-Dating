import OpenAI from "openai";

// Default models
const EMBEDDING_MODEL = "text-embedding-3-small";
const CHAT_MODEL = "gpt-4o-mini";

let openai: OpenAI | undefined;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "Missing OPENAI_API_KEY environment variable for this Convex deployment.",
      );
    }

    openai = new OpenAI({ apiKey });
  }

  return openai;
}

/**
 * Generate an embedding vector for the given text
 * Uses the text-embedding-3-small model (1536 dimensions)
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await getOpenAIClient().embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });

  return response.data[0].embedding;
}

/**
 * Generate a chat completion for the given prompt
 * Uses gpt-4o-mini model by default
 */
export async function generateChatCompletion(
  prompt: string,
  options?: {
    maxTokens?: number;
    temperature?: number;
  },
): Promise<string> {
  const response = await getOpenAIClient().chat.completions.create({
    model: CHAT_MODEL,
    messages: [{ role: "user", content: prompt }],
    max_tokens: options?.maxTokens ?? 150,
    temperature: options?.temperature ?? 0.7,
  });

  return response.choices[0].message.content ?? "";
}
