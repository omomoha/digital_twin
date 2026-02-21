import type { TwinProfile } from '../types/twin';

const EXPORT_FILENAME = 'digital-twin-profile.json';

/** Serialize profile for export (no sensitive keys). */
export function exportProfileToJson(profile: TwinProfile): string {
  return JSON.stringify(profile, null, 2);
}

/** Trigger download of profile as JSON file. */
export function downloadProfile(profile: TwinProfile): void {
  const blob = new Blob([exportProfileToJson(profile)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = EXPORT_FILENAME;
  a.click();
  URL.revokeObjectURL(url);
}

/** Parse imported JSON into a profile (with validation). */
export function parseImportedProfile(json: string): TwinProfile {
  const raw = JSON.parse(json) as unknown;
  if (!raw || typeof raw !== 'object') throw new Error('Invalid profile file.');
  const p = raw as Record<string, unknown>;
  return {
    name: typeof p.name === 'string' ? p.name : '',
    about: typeof p.about === 'string' ? p.about : '',
    linkedinUrl: typeof p.linkedinUrl === 'string' ? p.linkedinUrl : '',
    experience: Array.isArray(p.experience) ? p.experience.filter((e): e is string => typeof e === 'string') : [],
    skills: Array.isArray(p.skills) ? p.skills.filter((s): s is string => typeof s === 'string') : [],
    beliefs: Array.isArray(p.beliefs) ? p.beliefs.filter((b): b is string => typeof b === 'string') : [],
    preferences: Array.isArray(p.preferences) ? p.preferences.filter((x): x is string => typeof x === 'string') : [],
    voiceSamples: Array.isArray(p.voiceSamples) ? p.voiceSamples.filter((v): v is string => typeof v === 'string') : [],
    articlesAboutMe: Array.isArray(p.articlesAboutMe)
      ? p.articlesAboutMe.filter(
          (a): a is { url: string; title?: string; excerpt?: string; fullText?: string; fetchedAt: string } =>
            a != null && typeof (a as { url?: string }).url === 'string'
        )
      : [],
    knowledgeBase: Array.isArray(p.knowledgeBase)
      ? p.knowledgeBase
          .filter((k) => k != null && typeof (k as { content?: string }).content === 'string')
          .map((k, i) => {
            const e = k as { id?: string; title?: string; content: string; updatedAt?: string };
            return {
              id: e.id || `kb-${i}-${Date.now()}`,
              title: typeof e.title === 'string' ? e.title : '',
              content: e.content,
              updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : new Date().toISOString(),
            };
          })
      : [],
    voiceTone: p.voiceTone === 'casual' || p.voiceTone === 'formal' ? p.voiceTone : 'neutral',
    responseLength: p.responseLength === 'short' || p.responseLength === 'long' ? p.responseLength : 'medium',
    catchphrases: Array.isArray(p.catchphrases) ? p.catchphrases.filter((c): c is string => typeof c === 'string') : [],
    model: typeof p.model === 'string' && p.model ? p.model : 'gpt-4o-mini',
    maxTokens: typeof p.maxTokens === 'number' && p.maxTokens > 0 ? Math.min(4096, Math.max(256, p.maxTokens)) : 1024,
    updatedAt: new Date().toISOString(),
  };
}
