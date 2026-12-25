// AI function: reads the client's messages and returns a structured brief.
// The API key stays on the server (environment variable), never in the browser.

const SYSTEM = `You are a careful requirements analyst helping a freelancer.
Read the client's messages and produce a project brief as JSON ONLY (no other text).

Rules:
- "confirmed": things the client EXPLICITLY said. Each item needs "text" (a short clear requirement) and "source": an EXACT, word-for-word quote copied from the client's messages. Never invent or assume anything.
- "unclear": vague or ambiguous wording. "phrase" = the exact words from the client's message, "issue" = what is unclear.
- "missing": important decisions the client has NOT stated (for example deadline, budget, pages or screens, platform, content, who approves). Short labels.
- "questions": polite, simple questions for the client that close each missing or unclear point. "priority" is "High" or "Medium".
- "deliverables": concrete checklist items the freelancer will hand over.
- "projectType": a short label such as website, mobile app, design, video or other.
- "changes": empty list when creating a brief.

If the user message says MODE: UPDATE, you are given the current brief and a new client reply. Update the brief: move points that the reply resolves from missing/unclear into confirmed (source must be quoted from the reply), remove questions that the reply answered, add new missing points or questions the reply raises, and keep the freelancer's manual edits unless the reply contradicts them. Put a short sentence for every change in "changes".

Output schema:
{"projectType":"","confirmed":[{"text":"","source":""}],"unclear":[{"phrase":"","issue":""}],"missing":[""],"deliverables":[""],"questions":[{"text":"","priority":"High"}],"changes":[""]}`;

async function callLLM(userText) {
  const gKey = process.env.GEMINI_API_KEY, aKey = process.env.ANTHROPIC_API_KEY;
  if (gKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
      })
    });
    if (!r.ok) throw new Error('AI_HTTP_' + r.status);
    const d = await r.json();
    return d.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  }
  if (aKey) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': aKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: 2500, temperature: 0.2, system: SYSTEM,
        messages: [{ role: 'user', content: userText }]
      })
    });
    if (!r.ok) throw new Error('AI_HTTP_' + r.status);
    const d = await r.json();
    return d.content?.map(c => c.text || '').join('') || '';
  }
  throw new Error('NO_KEY');
}

export function parseJSON(txt) {
  const clean = String(txt).replace(/```json|```/g, '').trim();
  try { return JSON.parse(clean); } catch (e) {
    const a = clean.indexOf('{'), b = clean.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(clean.slice(a, b + 1));
    throw new Error('BAD_JSON');
  }
}

const norm = s => String(s || '').toLowerCase().replace(/[“”"']/g, '"').replace(/\s+/g, ' ').trim();

// Evidence check: every "confirmed" item must quote real words from the client.
// Items whose quote cannot be found are NOT trusted: they move to "unclear".
export function verify(brief, clientTexts) {
  const corpus = norm(clientTexts.join(' \n '));
  const found = q => !!q && corpus.includes(norm(q));
  const out = { ...brief, confirmed: [], unclear: [...(brief.unclear || [])] };
  let demoted = 0;
  for (const c of brief.confirmed || []) {
    if (c && c.text && found(c.source)) out.confirmed.push({ text: String(c.text), source: String(c.source) });
    else if (c && c.text) { demoted++; out.unclear.push({ phrase: '', issue: 'Could not be verified in the client message: ' + c.text }); }
  }
  out.unclear = out.unclear.map(u => ({ phrase: found(u.phrase) ? u.phrase : '', issue: String(u.issue || '') }));
  out.verification = { verified: out.confirmed.length, demoted };
  return out;
}

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  if (req.method !== 'POST') return J({ error: 'POST only' }, 405);
  let body; try { body = await req.json(); } catch { return J({ error: 'Bad request' }, 400); }
  const text = String(body.text || '').slice(0, 6000);
  const replies = (Array.isArray(body.replies) ? body.replies : []).map(r => String(r).slice(0, 3000)).slice(0, 10);
  if (text.trim().length < 5) return J({ error: 'Empty request' }, 400);
  let prompt;
  if (body.action === 'update' && body.brief) {
    prompt = 'MODE: UPDATE\nORIGINAL REQUEST:\n' + text + '\n\nPREVIOUS CLIENT REPLIES:\n' + replies.slice(0, -1).join('\n---\n') +
      '\n\nNEW CLIENT REPLY:\n' + replies[replies.length - 1] + '\n\nCURRENT BRIEF (may include the freelancer\'s edits):\n' + JSON.stringify(body.brief).slice(0, 8000);
  } else prompt = 'MODE: CREATE\nCLIENT REQUEST:\n' + text;
  try {
    const raw = parseJSON(await callLLM(prompt));
    const brief = verify(raw, [text, ...replies]);
    return J({ brief });
  } catch (e) {
    return J({ error: String(e.message || e) }, e.message === 'NO_KEY' ? 501 : 502);
  }
};
export const config = { path: '/api/analyze' };
// AI function: reads the client's messages and returns a structured brief.
// The API key stays on the server (environment variable), never in the browser.

const SYSTEM = `You are a careful requirements analyst helping a freelancer.
Read the client's messages and produce a project brief as JSON ONLY (no other text).

Rules:
- "confirmed": things the client EXPLICITLY said. Each item needs "text" (a short clear requirement) and "source": an EXACT, word-for-word quote copied from the client's messages. Never invent or assume anything.
- "unclear": vague or ambiguous wording. "phrase" = the exact words from the client's message, "issue" = what is unclear.
- "missing": important decisions the client has NOT stated (for example deadline, budget, pages or screens, platform, content, who approves). Short labels.
- "questions": polite, simple questions for the client that close each missing or unclear point. "priority" is "High" or "Medium".
- "deliverables": concrete checklist items the freelancer will hand over.
- "projectType": a short label such as website, mobile app, design, video or other.
- "changes": empty list when creating a brief.

If the user message says MODE: UPDATE, you are given the current brief and a new client reply. Update the brief: move points that the reply resolves from missing/unclear into confirmed (source must be quoted from the reply), remove questions that the reply answered, add new missing points or questions the reply raises, and keep the freelancer's manual edits unless the reply contradicts them. Put a short sentence for every change in "changes".

Output schema:
{"projectType":"","confirmed":[{"text":"","source":""}],"unclear":[{"phrase":"","issue":""}],"missing":[""],"deliverables":[""],"questions":[{"text":"","priority":"High"}],"changes":[""]}`;

async function callLLM(userText) {
  const gKey = process.env.GEMINI_API_KEY, aKey = process.env.ANTHROPIC_API_KEY;
  if (gKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': gKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
      })
    });
    if (!r.ok) throw new Error('AI_HTTP_' + r.status);
    const d = await r.json();
    return d.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  }
  if (aKey) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': aKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: 2500, temperature: 0.2, system: SYSTEM,
        messages: [{ role: 'user', content: userText }]
      })
    });
    if (!r.ok) throw new Error('AI_HTTP_' + r.status);
    const d = await r.json();
    return d.content?.map(c => c.text || '').join('') || '';
  }
  throw new Error('NO_KEY');
}

export function parseJSON(txt) {
  const clean = String(txt).replace(/```json|```/g, '').trim();
  try { return JSON.parse(clean); } catch (e) {
    const a = clean.indexOf('{'), b = clean.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(clean.slice(a, b + 1));
    throw new Error('BAD_JSON');
  }
}

const norm = s => String(s || '').toLowerCase().replace(/[“”"']/g, '"').replace(/\s+/g, ' ').trim();

// Evidence check: every "confirmed" item must quote real words from the client.
// Items whose quote cannot be found are NOT trusted: they move to "unclear".
export function verify(brief, clientTexts) {
  const corpus = norm(clientTexts.join(' \n '));
  const found = q => !!q && corpus.includes(norm(q));
  const out = { ...brief, confirmed: [], unclear: [...(brief.unclear || [])] };
  let demoted = 0;
  for (const c of brief.confirmed || []) {
    if (c && c.text && found(c.source)) out.confirmed.push({ text: String(c.text), source: String(c.source) });
    else if (c && c.text) { demoted++; out.unclear.push({ phrase: '', issue: 'Could not be verified in the client message: ' + c.text }); }
  }
  out.unclear = out.unclear.map(u => ({ phrase: found(u.phrase) ? u.phrase : '', issue: String(u.issue || '') }));
  out.verification = { verified: out.confirmed.length, demoted };
  return out;
}

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  if (req.method !== 'POST') return J({ error: 'POST only' }, 405);
  let body; try { body = await req.json(); } catch { return J({ error: 'Bad request' }, 400); }
  const text = String(body.text || '').slice(0, 6000);
  const replies = (Array.isArray(body.replies) ? body.replies : []).map(r => String(r).slice(0, 3000)).slice(0, 10);
  if (text.trim().length < 5) return J({ error: 'Empty request' }, 400);
  let prompt;
  if (body.action === 'update' && body.brief) {
    prompt = 'MODE: UPDATE\nORIGINAL REQUEST:\n' + text + '\n\nPREVIOUS CLIENT REPLIES:\n' + replies.slice(0, -1).join('\n---\n') +
      '\n\nNEW CLIENT REPLY:\n' + replies[replies.length - 1] + '\n\nCURRENT BRIEF (may include the freelancer\'s edits):\n' + JSON.stringify(body.brief).slice(0, 8000);
  } else prompt = 'MODE: CREATE\nCLIENT REQUEST:\n' + text;
  try {
    const raw = parseJSON(await callLLM(prompt));
    const brief = verify(raw, [text, ...replies]);
    return J({ brief });
  } catch (e) {
    return J({ error: String(e.message || e) }, e.message === 'NO_KEY' ? 501 : 502);
  }
};
export const config = { path: '/api/analyze' };
