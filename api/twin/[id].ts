import type { VercelRequest, VercelResponse } from '@vercel/node';
import { kv } from '@vercel/kv';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = req.query.id as string;
  if (!id) {
    return res.status(400).json({ error: 'Missing twin id' });
  }

  const key = `twin:${id}`;

  try {
    if (req.method === 'GET') {
      const raw = await kv.get<string>(key);
      if (!raw) return res.status(404).json({ error: 'Twin not found' });
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return res.status(200).json({ profile: data.profile });
    }

    if (req.method === 'PUT') {
      const secret = (req.headers['x-admin-secret'] as string) || (req.body?.adminSecret as string);
      const raw = await kv.get<string>(key);
      if (!raw) return res.status(404).json({ error: 'Twin not found' });
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (data.adminSecret !== secret) {
        return res.status(403).json({ error: 'Invalid admin secret' });
      }
      const profile = (req.body?.profile ?? req.body) as Record<string, unknown>;
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Missing profile' });
      }
      const updated = {
        profile: { ...profile, updatedAt: new Date().toISOString() },
        adminSecret: data.adminSecret,
      };
      await kv.set(key, JSON.stringify(updated));
      return res.status(200).json({ ok: true, shareUrl: `/chat/${id}` });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error('twin get/put', e);
    const msg = e instanceof Error ? e.message : 'Server error';
    if (msg.includes('KV') || msg.includes('redis') || msg.includes('connection')) {
      return res.status(503).json({
        error: 'Storage not configured. Add a KV (Redis) store in the Vercel project.',
      });
    }
    return res.status(500).json({ error: msg });
  }
}
