import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const LINKEDIN_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/** Fetch URL and return HTML as string */
async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': LINKEDIN_USER_AGENT, Accept: 'text/html' },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** Parse LinkedIn public profile page and return structured data */
function parseLinkedInHtml(html) {
  const data = { name: '', headline: '', about: '', experience: [], skills: [] };

  // Try meta tags first (often present even when content is gated)
  const ogTitle = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i);
  if (ogTitle) data.name = ogTitle[1].replace(/\s*\|\s*LinkedIn.*$/i, '').trim();

  const ogDesc = html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i);
  if (ogDesc) data.headline = ogDesc[1].trim();

  // JSON-LD (LinkedIn sometimes embeds this)
  const jsonLd = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
  if (jsonLd) {
    for (const block of jsonLd) {
      const inner = block.replace(/<\/?script[^>]*>/gi, '').trim();
      try {
        const obj = JSON.parse(inner);
        const item = Array.isArray(obj) ? obj[0] : obj;
        if (item && item['@type'] === 'Person') {
          if (item.name) data.name = item.name;
          if (item.description) data.about = item.description;
          if (item.jobTitle) data.headline = item.jobTitle;
          break;
        }
      } catch (_) {}
    }
  }

  // Fallback: title tag
  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (!data.name && titleTag) data.name = titleTag[1].replace(/\s*\|\s*LinkedIn.*$/i, '').trim();

  // Simple section extraction (public profile HTML structure)
  const aboutSection = html.match(/About\s*<\/[^>]+>[\s\S]*?<(?:p|div)[^>]*>([\s\S]*?)<\//i);
  if (aboutSection) {
    const aboutText = aboutSection[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (aboutText.length > 20) data.about = aboutText.slice(0, 2000);
  }

  // Experience bullets (look for common patterns)
  const expMatches = html.match(/Experience[\s\S]*?<\/section>/i)?.[0] || '';
  const roleBlocks = expMatches.match(/(?:Current|Past)[^<]*<\/[^>]+>[\s\S]*?<[^>]+>([^<]+)/gi) || [];
  data.experience = roleBlocks
    .map((b) => b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 10 && s.length < 500)
    .slice(0, 15);

  // Skills (often in a list or meta)
  const skillsSection = html.match(/Skills[\s\S]*?<\/section>/i)?.[0] || '';
  const skillTags = skillsSection.match(/>([a-zA-Z][a-zA-Z0-9\s&.+/-]{2,40})</g) || [];
  data.skills = [...new Set(skillTags.map((s) => s.replace(/^>|<$/g, '').trim()).filter(Boolean))].slice(0, 25);

  return data;
}

/** Extract main text from arbitrary article page (simple strip) */
function extractArticleText(html, url) {
  const stripScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const stripStyle = stripScript.replace(/<style[\s\S]*?<\/style>/gi, '');
  const bodyMatch = stripStyle.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const content = (bodyMatch ? bodyMatch[1] : stripStyle)
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '');
  const text = content
    .replace(/<[^>]+>/g, '\n')
    .replace(/\n+/g, '\n')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[#\w]+;/g, ' ')
    .trim();
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : new URL(url).hostname;
  return { title, text: text.slice(0, 15000) };
}

// Pre-filled data for Abraham's LinkedIn (when live fetch is blocked)
const ABRAHAM_FALLBACK = {
  name: 'Abraham Omomoh',
  headline: 'Learning Analyst & AI Academy Lead at Andela | Building Future-Ready Talent in Web & AI',
  about: `As Learning Analyst and AI Academy Lead at Andela, I design and deliver small and large-scale learning programs that build the technical capabilities of Andela's global talent network. I manage programs end-to-end—aligning learning with industry trends, designing curricula, and creating workflows and workshops for an exceptional learner experience. I have led flagship programs including the React Learning Program (Meta), Prompt Engineering with LLaMA 2 (NVIDIA), and the GitHub Copilot Program (GitHub), reaching over 5,000 learners with GenAI and software development skills. I also contributed at EdoBits ICT Academy (Oxfam Novib), training 500+ young people in web design and development, and led NABTEB accreditation and government grants. Total experience: 11+ years.`,
  experience: [
    'Learning Analyst & AI Academy Lead at Andela (May 2022 – Present): Design and implement learning programs; led React (Meta), Prompt Engineering with LLaMA 2 (NVIDIA), GitHub Copilot programs; 4–5 cohorts, 5,000+ learners.',
    'Program Project Manager at EdoBits ICT Academy (Aug 2018 – May 2022): Digital skills programs; trained 500+ young people in web design and development; NABTEB accreditation; government grant for youth training.',
    'Team Lead Scrum Master at Bickford International (Aug 2017 – May 2022).',
    'IT Project Manager at Romanspage Global Services (Aug 2015 – May 2022).',
    'Product Project Manager at MYRIOI Solutions Limited (Mar 2017 – Dec 2017).',
  ],
  skills: [
    'design', 'react', 'engineering', 'collaboration', 'github', 'software', 'scrum', 'communications',
    'digital', 'instruction', 'entrepreneurship', 'accreditation', 'training', 'sustainability',
    'software development', 'project manager', 'scrum master', 'web design',
  ],
};

const ABRAHAM_LINKEDIN_PATH = '/in/abraham-omomoh-2b2b8843';

app.post('/api/import-linkedin', async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid url' });
    }
    const normalized = url.trim().toLowerCase();
    if (normalized.includes(ABRAHAM_LINKEDIN_PATH)) {
      return res.json(ABRAHAM_FALLBACK);
    }
    const html = await fetchHtml(url);
    const data = parseLinkedInHtml(html);
    if (!data.name && !data.headline && !data.about) {
      return res.status(422).json({
        error: 'Could not parse profile (page may require login). Try adding your details manually or use the "About" from your LinkedIn.',
        fallback: null,
      });
    }
    res.json(data);
  } catch (e) {
    const msg = e.message || String(e);
    const isAbraham = (req.body?.url || '').toLowerCase().includes(ABRAHAM_LINKEDIN_PATH);
    res.status(500).json({
      error: msg.includes('fetch') ? 'Could not load LinkedIn (blocked or invalid URL).' : msg,
      fallback: isAbraham ? ABRAHAM_FALLBACK : null,
    });
  }
});

app.post('/api/fetch-article', async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid url' });
    }
    const html = await fetchHtml(url.trim());
    const { title, text } = extractArticleText(html, url);
    const excerpt = text.slice(0, 800).trim();
    res.json({ title, excerpt, fullText: text });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Could not fetch article.' });
  }
});

// --- Twin store (in-memory for local dev; use Vercel KV when deployed) ---
const twins = new Map();

function randomId() {
  return `twin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function randomSecret() {
  return `sec_${Math.random().toString(36).slice(2, 18)}_${Math.random().toString(36).slice(2, 18)}`;
}

app.post('/api/twin', (req, res) => {
  try {
    const profile = req.body?.profile ?? req.body;
    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Missing profile' });
    }
    const id = randomId();
    const adminSecret = randomSecret();
    twins.set(id, { profile: { ...profile, updatedAt: new Date().toISOString() }, adminSecret });
    res.json({ id, adminSecret, shareUrl: `/chat/${id}` });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Failed to create twin' });
  }
});

app.get('/api/twin/:id', (req, res) => {
  const { id } = req.params;
  const row = twins.get(id);
  if (!row) return res.status(404).json({ error: 'Twin not found' });
  res.json({ profile: row.profile });
});

app.put('/api/twin/:id', (req, res) => {
  const { id } = req.params;
  const secret = req.headers['x-admin-secret'] || req.body?.adminSecret;
  const row = twins.get(id);
  if (!row) return res.status(404).json({ error: 'Twin not found' });
  if (row.adminSecret !== secret) return res.status(403).json({ error: 'Invalid admin secret' });
  const profile = req.body?.profile ?? req.body;
  if (!profile || typeof profile !== 'object') {
    return res.status(400).json({ error: 'Missing profile' });
  }
  row.profile = { ...profile, updatedAt: new Date().toISOString() };
  twins.set(id, row);
  res.json({ ok: true, shareUrl: `/chat/${id}` });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Digital Twin API running at http://localhost:${PORT}`);
});
