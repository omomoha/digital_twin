import type { VercelRequest, VercelResponse } from '@vercel/node';
import { kv } from '@vercel/kv';

function randomId(): string {
  return `twin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function randomSecret(): string {
  return `sec_${Math.random().toString(36).slice(2, 18)}_${Math.random().toString(36).slice(2, 18)}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const profile = (req.body?.profile ?? req.body) as Record<string, unknown>;
    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Missing profile' });
    }

    const id = randomId();
    const adminSecret = randomSecret();
    const payload = {
      profile: { ...profile, updatedAt: new Date().toISOString() },
      adminSecret,
    };

    await kv.set(`twin:${id}`, JSON.stringify(payload));

    res.status(200).json({
      id,
      adminSecret,
      shareUrl: `/chat/${id}`,
    });
  } catch (e) {
    console.error('twin create', e);
    const msg = e instanceof Error ? e.message : 'Failed to create twin';
    if (msg.includes('KV') || msg.includes('redis') || msg.includes('connection')) {
      return res.status(503).json({
        error: 'Storage not configured. Add a KV (Redis) store in the Vercel project and set KV_REST_API_URL and KV_REST_API_TOKEN.',
      });
    }
    return res.status(500).json({ error: msg });
  }
}
