export interface ArticleAboutMe {
  url: string;
  title?: string;
  excerpt?: string;
  fullText?: string;
  fetchedAt: string;
}

/** Single entry in the twin's knowledge base (facts, FAQs, updates you add over time). */
export interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export type VoiceTone = 'casual' | 'neutral' | 'formal';
export type ResponseLength = 'short' | 'medium' | 'long';

export interface TwinProfile {
  name: string;
  about: string;
  linkedinUrl: string;
  experience: string[];
  skills: string[];
  beliefs: string[];
  preferences: string[];
  voiceSamples: string[];
  articlesAboutMe: ArticleAboutMe[];
  /** Knowledge base: facts, FAQs, and updates you add over time */
  knowledgeBase: KnowledgeEntry[];
  /** Structured voice: tone (casual/neutral/formal) */
  voiceTone: VoiceTone;
  /** Preferred response length */
  responseLength: ResponseLength;
  /** Phrases you actually use – twin can drop these in when natural */
  catchphrases: string[];
  /** OpenAI model for chat */
  model: string;
  /** Max tokens per reply */
  maxTokens: number;
  updatedAt: string;
}

export const defaultProfile: TwinProfile = {
  name: '',
  about: '',
  linkedinUrl: '',
  experience: [],
  skills: [],
  beliefs: [],
  preferences: [],
  voiceSamples: [],
  articlesAboutMe: [],
  knowledgeBase: [],
  voiceTone: 'neutral',
  responseLength: 'medium',
  catchphrases: [],
  model: 'gpt-4o-mini',
  maxTokens: 1024,
  updatedAt: new Date().toISOString(),
};

/** Max number of messages to send to the API (user + assistant pairs); older messages are dropped. */
export const CHAT_CONTEXT_MAX_MESSAGES = 24;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  at: string;
}
