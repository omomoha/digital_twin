const API = '/api';

export interface LinkedInImportResult {
  name?: string;
  headline?: string;
  about?: string;
  experience?: string[];
  skills?: string[];
}

export async function importFromLinkedIn(url: string): Promise<LinkedInImportResult> {
  const res = await fetch(`${API}/import-linkedin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: url.trim() }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (data.fallback) return data.fallback;
    throw new Error(data.error || `Import failed (${res.status})`);
  }
  return data;
}

export interface FetchArticleResult {
  title?: string;
  excerpt?: string;
  fullText?: string;
}

export async function fetchArticle(url: string): Promise<FetchArticleResult> {
  const res = await fetch(`${API}/fetch-article`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: url.trim() }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Fetch failed (${res.status})`);
  return data;
}
