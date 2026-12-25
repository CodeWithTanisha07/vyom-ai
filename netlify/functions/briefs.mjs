// Saves and loads briefs so they can be reopened and shared by link.
import { getStore } from '@netlify/blobs';
import { randomBytes } from 'node:crypto';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const okId = id => /^[a-f0-9]{10}$/.test(id || '');

export default async (req) => {
  const store = getStore({ name: 'briefs', consistency: 'strong' });
  const url = new URL(req.url);
  try {
    if (req.method === 'GET') {
      const id = url.searchParams.get('id');
      if (!okId(id)) return J({ error: 'Bad id' }, 400);
      const data = await store.get(id, { type: 'json' });
      return data ? J({ brief: data }) : J({ error: 'Not found' }, 404);
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      const raw = await req.text();
      if (raw.length > 200000) return J({ error: 'Too large' }, 413);
      const body = JSON.parse(raw);
      const brief = body.brief;
      if (!brief || typeof brief !== 'object') return J({ error: 'No brief' }, 400);
      let id = body.id;
      if (req.method === 'POST' || !okId(id)) id = randomBytes(5).toString('hex');
      await store.setJSON(id, { ...brief, savedAt: new Date().toISOString() });
      return J({ id });
    }
    return J({ error: 'Method not allowed' }, 405);
  } catch (e) { return J({ error: 'Server error' }, 500); }
};
export const config = { path: '/api/briefs' };
