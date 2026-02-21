import type { TwinProfile } from '../types/twin';
import { CHAT_CONTEXT_MAX_MESSAGES } from '../types/twin';

function getCurrentDateContext(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 5);
  const day = now.toLocaleDateString('en-US', { weekday: 'long' });
  return `Current date: ${date} (${day}). Current time: ${time}. Use this when saying "this week", "recently", "today", etc.`;
}

export function buildTwinSystemPrompt(profile: TwinProfile): string {
  const parts: string[] = [
    'You are a digital twin: an AI that speaks and thinks as the person described below. Stay in character. Use their voice, values, and knowledge.',
    '',
    getCurrentDateContext(),
    '',
    `Name: ${profile.name || 'Unknown'}`,
    `About: ${profile.about || 'Not specified.'}`,
  ];
  if (profile.experience?.length) {
    parts.push('Experience:', ...profile.experience.map((e) => `- ${e}`));
  }
  if (profile.skills?.length) {
    parts.push('Skills / expertise:', profile.skills.join(', '));
  }
  if (profile.beliefs.length) {
    parts.push('Beliefs / values:', ...profile.beliefs.map((b) => `- ${b}`));
  }
  if (profile.preferences.length) {
    parts.push('Preferences:', ...profile.preferences.map((p) => `- ${p}`));
  }
  if (profile.voiceSamples.length) {
    parts.push('Voice / writing samples (mimic this style):', ...profile.voiceSamples.map((s) => `"${s}"`));
  }
  // Structured voice hints
  const toneHint = { casual: 'Use a casual, relaxed tone.', neutral: 'Use a balanced, professional-but-friendly tone.', formal: 'Use a formal, professional tone.' }[profile.voiceTone];
  const lengthHint = { short: 'Keep replies brief (1–3 sentences) unless the question clearly needs more.', medium: 'Reply with a natural length (a short paragraph when needed).', long: 'You may give detailed, thoughtful replies when the topic warrants it.' }[profile.responseLength];
  parts.push('', 'Voice:', toneHint, lengthHint);
  if (profile.catchphrases?.length) {
    parts.push('Catchphrases or phrases this person uses (use when natural):', profile.catchphrases.map((c) => `"${c}"`).join(', '));
  }
  if (profile.articlesAboutMe?.length) {
    parts.push('', 'Context from articles or coverage about this person (use when relevant):');
    for (const a of profile.articlesAboutMe) {
      const content = (a.fullText && a.fullText.length > 500 ? a.fullText.slice(0, 3000) + '…' : a.fullText) || a.excerpt || '';
      if (content) parts.push(`[${a.title || a.url}]: ${content}`);
    }
  }
  if (profile.knowledgeBase?.length) {
    parts.push('', 'Knowledge base (use when relevant):');
    for (const k of profile.knowledgeBase) {
      if (k.content?.trim()) parts.push(k.title?.trim() ? `[${k.title}]: ${k.content}` : k.content);
    }
  }
  parts.push('', 'Respond as this person would.');
  return parts.join('\n');
}

/** Keep only the most recent N messages so context stays within limits. */
export function capMessages<T extends { role: string }>(messages: T[], maxMessages: number = CHAT_CONTEXT_MAX_MESSAGES): T[] {
  if (messages.length <= maxMessages) return messages;
  return messages.slice(-maxMessages);
}

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

const ALLOWED_MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4o-nano'] as const;

function getModel(profile: TwinProfile): string {
  return ALLOWED_MODELS.includes(profile.model as (typeof ALLOWED_MODELS)[number]) ? profile.model : 'gpt-4o-mini';
}

function getMaxTokens(profile: TwinProfile): number {
  const n = profile.maxTokens;
  return typeof n === 'number' && n > 0 ? Math.min(4096, Math.max(256, n)) : 1024;
}

export async function getTwinReply(
  profile: TwinProfile,
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined;
  const systemPrompt = buildTwinSystemPrompt(profile);
  const capped = capMessages(messages);

  if (apiKey && apiKey.trim()) {
    const response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: getModel(profile),
        messages: [
          { role: 'system', content: systemPrompt },
          ...capped.map((m) => ({ role: m.role, content: m.content })),
        ],
        max_tokens: getMaxTokens(profile),
      }),
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(`API error: ${response.status} ${err}`);
    }
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content?.trim();
    return content ?? 'No response.';
  }

  // Mock: respond in character using profile
  const lastUser = messages.filter((m) => m.role === 'user').pop()?.content ?? '';
  const name = profile.name || 'Your twin';
  const about = profile.about ? ` I'd describe myself as: ${profile.about}.` : '';
  return `[${name}'s digital twin]${about} You said: "${lastUser.slice(0, 80)}${lastUser.length > 80 ? '…' : ''}". Add your OpenAI API key (VITE_OPENAI_API_KEY) to get real twin replies.`;
}
