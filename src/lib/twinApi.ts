import type { TwinProfile } from '../types/twin';

const API = '/api/twin';

export interface CreateTwinResult {
  id: string;
  adminSecret: string;
  shareUrl: string;
}

export async function createTwin(profile: TwinProfile): Promise<CreateTwinResult> {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Failed to create twin (${res.status})`);
  return data;
}

export async function getTwin(id: string): Promise<{ profile: TwinProfile }> {
  const res = await fetch(`${API}/${encodeURIComponent(id)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Twin not found (${res.status})`);
  return data;
}

export async function updateTwin(id: string, profile: TwinProfile, adminSecret: string): Promise<{ ok: boolean; shareUrl: string }> {
  const res = await fetch(`${API}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Secret': adminSecret,
    },
    body: JSON.stringify(profile),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Failed to update (${res.status})`);
  return data;
}

export function getShareUrl(twinId: string): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/chat/${twinId}`;
  }
  return `/chat/${twinId}`;
}

const SHARE_ID_KEY = 'digital_twin_share_id';
const SHARE_SECRET_KEY = 'digital_twin_share_secret';

export function getStoredShare(): { id: string; secret: string } | null {
  try {
    const id = localStorage.getItem(SHARE_ID_KEY);
    const secret = localStorage.getItem(SHARE_SECRET_KEY);
    if (id && secret) return { id, secret };
  } catch (_) {}
  return null;
}

export function setStoredShare(id: string, secret: string): void {
  localStorage.setItem(SHARE_ID_KEY, id);
  localStorage.setItem(SHARE_SECRET_KEY, secret);
}

export function clearStoredShare(): void {
  localStorage.removeItem(SHARE_ID_KEY);
  localStorage.removeItem(SHARE_SECRET_KEY);
}
