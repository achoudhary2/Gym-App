import OpenAI from 'openai';
import { type CoachContext, systemPrompt } from './context';
import { sampleReply } from './sample';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}
export interface Usage {
  tokensIn: number;
  tokensOut: number;
}
type Env = Record<string, string | undefined>;

const MAX_REPLY_TOKENS = 600;

export const hasLiveAssistant = (env: Env = process.env) => Boolean(env.DEEPSEEK_API_KEY);

/** Streams a reply. Retries failed connections, and reports token use when the reply ends. */
export async function* streamReply(options: {
  context: CoachContext;
  /** Earlier turns, ending with the member's new message. */
  turns: ChatTurn[];
  signal?: AbortSignal;
  onUsage?: (usage: Usage) => void;
  env?: Env;
  fetch?: typeof fetch;
}): AsyncGenerator<string> {
  const { context, turns, signal, onUsage, env = process.env } = options;
  if (!hasLiveAssistant(env)) {
    yield sampleReply(context, turns.at(-1)?.content ?? '');
    return;
  }
  const model = env.DEEPSEEK_CHAT_MODEL;
  if (!model) throw new Error('DEEPSEEK_CHAT_MODEL is not set');
  const client = new OpenAI({
    apiKey: env.DEEPSEEK_API_KEY,
    baseURL: env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    maxRetries: 2,
    timeout: 30_000,
    fetch: options.fetch,
  });
  const stream = await client.chat.completions.create(
    {
      model,
      stream: true,
      stream_options: { include_usage: true },
      max_tokens: MAX_REPLY_TOKENS,
      messages: [{ role: 'system', content: systemPrompt(context) }, ...turns],
    },
    { signal },
  );
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
    if (chunk.usage) {
      onUsage?.({
        tokensIn: chunk.usage.prompt_tokens,
        tokensOut: chunk.usage.completion_tokens,
      });
    }
  }
}
