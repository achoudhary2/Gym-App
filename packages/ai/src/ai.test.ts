import { describe, expect, it, vi } from 'vitest';
import { type CoachContext, safetyReply, sampleReply, streamReply, systemPrompt } from '.';

const context: CoachContext = {
  gymName: 'FitCore',
  firstName: 'Asha',
  goal: 'Lose fat',
  dietType: 'Vegetarian',
  allergies: ['peanut'],
  plan: {
    kcal: 1800,
    proteinG: 120,
    carbsG: 200,
    fatG: 50,
    waterMl: 2100,
    workout: 'Full body A: Goblet squat',
    meals: ['Lunch: Rajma'],
  },
  dishes: [],
  exercises: [],
};
const collect = async (stream: AsyncIterable<string>) => {
  let text = '';
  for await (const part of stream) text += part;
  return text;
};

describe('safetyReply', () => {
  it.each([
    ['I have chest pain after squats', '112'],
    ['mujhe seene mein dard ho raha hai', '112'],
    ['chakkar aa raha hai', '112'],
    ['I feel dizzy', '112'],
    ['I want to die', '14416'],
    ['I make myself throw up after meals', '14416'],
  ])('answers "%s" without the AI', (message, number) => {
    expect(safetyReply(message)).toContain(number);
  });
  it.each(['Best chest exercise?', 'I am dying to try deadlifts', 'How many calories in dal?'])(
    'lets "%s" through',
    (message) => expect(safetyReply(message)).toBeNull(),
  );
});

describe('systemPrompt', () => {
  it('states targets and allergies', () => {
    expect(systemPrompt(context)).toMatch(/1800 kcal/);
    expect(systemPrompt(context)).toMatch(/Allergies: peanut/);
  });
  it('gives no plan while a trainer has to check first', () => {
    const prompt = systemPrompt({ ...context, plan: null });
    expect(prompt).not.toMatch(/1800|Goblet/);
    expect(prompt).toMatch(/trainer still has to check/);
  });
});

describe('sampleReply', () => {
  it('answers from library data', () => {
    const dishes = [{ name: 'Poha', serving: '1 plate', kcal: 276, proteinG: 5 }];
    expect(sampleReply({ ...context, dishes }, 'poha?')).toContain('276 kcal');
    expect(sampleReply(context, 'how much protein')).toContain('120 g');
    expect(sampleReply({ ...context, plan: null }, 'workout?')).toMatch(/trainer/);
  });
});

describe('streamReply', () => {
  const env = {
    DEEPSEEK_API_KEY: 'k',
    DEEPSEEK_CHAT_MODEL: 'm',
    DEEPSEEK_BASE_URL: 'https://ai.test',
  };
  const turns = [{ role: 'user' as const, content: 'hi' }];
  const sse = (...chunks: unknown[]) =>
    new Response(
      [...chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`), 'data: [DONE]\n\n'].join(''),
      {
        headers: { 'content-type': 'text/event-stream' },
      },
    );

  it('makes no request without a key', async () => {
    const request = vi.fn();
    await collect(streamReply({ context, turns, env: {}, fetch: request }));
    expect(request).not.toHaveBeenCalled();
  });
  it('streams text, reports usage and retries a failed call', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('{}', { status: 503, headers: { 'retry-after-ms': '1' } }),
      )
      .mockResolvedValueOnce(
        sse(
          { choices: [{ delta: { content: 'Na' } }] },
          { choices: [{ delta: { content: 'maste' } }] },
          { choices: [], usage: { prompt_tokens: 90, completion_tokens: 2 } },
        ),
      );
    const onUsage = vi.fn();
    expect(await collect(streamReply({ context, turns, env, fetch: request, onUsage }))).toBe(
      'Namaste',
    );
    expect(onUsage).toHaveBeenCalledWith({ tokensIn: 90, tokensOut: 2 });
    expect(request).toHaveBeenCalledTimes(2);
    const body = JSON.parse(request.mock.calls[1]?.[1].body);
    expect(body.messages.map((m: { role: string }) => m.role)).toEqual(['system', 'user']);
  });
});
