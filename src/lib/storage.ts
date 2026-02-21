import type { TwinProfile, ChatMessage } from '../types/twin';
import { defaultProfile } from '../types/twin';

const PROFILE_KEY = 'digital_twin_profile';
const CHAT_KEY = 'digital_twin_chat';

export function getChatKey(shareTwinId?: string | null): string {
  return shareTwinId ? `digital_twin_chat_share_${shareTwinId}` : CHAT_KEY;
}

export function loadProfile(): TwinProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...defaultProfile };
    const parsed = JSON.parse(raw) as TwinProfile;
    return {
      name: parsed.name ?? '',
      about: parsed.about ?? '',
      linkedinUrl: parsed.linkedinUrl ?? '',
      experience: Array.isArray(parsed.experience) ? parsed.experience : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      beliefs: Array.isArray(parsed.beliefs) ? parsed.beliefs : [],
      preferences: Array.isArray(parsed.preferences) ? parsed.preferences : [],
      voiceSamples: Array.isArray(parsed.voiceSamples) ? parsed.voiceSamples : [],
      articlesAboutMe: Array.isArray(parsed.articlesAboutMe) ? parsed.articlesAboutMe : [],
      knowledgeBase: Array.isArray(parsed.knowledgeBase)
        ? parsed.knowledgeBase
            .filter((e: { content?: string }) => e && typeof (e as { content?: string }).content === 'string')
            .map((e: { id?: string; title?: string; content: string; updatedAt?: string }, i: number) => ({
              id: (e as { id?: string }).id || `kb-${i}-${Date.now()}`,
              title: typeof (e as { title?: string }).title === 'string' ? (e as { title: string }).title : '',
              content: (e as { content: string }).content,
              updatedAt: typeof (e as { updatedAt?: string }).updatedAt === 'string' ? (e as { updatedAt: string }).updatedAt : new Date().toISOString(),
            }))
        : [],
      voiceTone: parsed.voiceTone === 'casual' || parsed.voiceTone === 'formal' ? parsed.voiceTone : 'neutral',
      responseLength: parsed.responseLength === 'short' || parsed.responseLength === 'long' ? parsed.responseLength : 'medium',
      catchphrases: Array.isArray(parsed.catchphrases) ? parsed.catchphrases : [],
      model: typeof parsed.model === 'string' && parsed.model ? parsed.model : 'gpt-4o-mini',
      maxTokens: typeof parsed.maxTokens === 'number' && parsed.maxTokens > 0 ? Math.min(4096, Math.max(256, parsed.maxTokens)) : 1024,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return { ...defaultProfile };
  }
}

export function saveProfile(profile: TwinProfile): void {
  const toSave = { ...profile, updatedAt: new Date().toISOString() };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(toSave));
}

export function loadChat(chatKey: string = CHAT_KEY): ChatMessage[] {
  try {
    const raw = localStorage.getItem(chatKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChat(messages: ChatMessage[], chatKey: string = CHAT_KEY): void {
  localStorage.setItem(chatKey, JSON.stringify(messages));
}

export function clearChat(): void {
  localStorage.removeItem(CHAT_KEY);
}
