# VYOM AI

Turning vague project requests into clear actionable project briefs.

Built by Tanisha Marwah (solo participant) for CodeWarriors India 2026.

## What it does
Paste a vague client request. VYOM AI creates a brief with confirmed requirements, unclear wording, missing decisions, a deliverables checklist and client questions. Everything is editable.

## Final round improvements
1. **AI understanding.** A serverless function sends the request to an LLM. Every confirmed requirement must quote the client's exact words. A verification step checks each quote against the client's text, and anything that cannot be verified is moved to "Unclear", so the AI cannot invent requirements.
2. **Reply-and-update loop.** Paste the client's reply and the brief updates: answered questions disappear, resolved items move to confirmed, new issues are added, and a "What changed" list is shown. The brief keeps versions (v1, v2, ...).
3. **Saved briefs, share link and PDF export.** Briefs are saved (Netlify Blobs) and opened by a share link. A saved-briefs list is kept in the browser. "Download PDF" produces a clean print-ready brief.

Fixes from Round 2: removed a regex feature that older Safari browsers did not support, made the clarity score fairer, and added a safe fallback to rule-based mode if the AI is unavailable.

## Project structure
- `index.html` : the whole user interface and the rule-based engine
- `netlify/functions/analyze.mjs` : AI call + evidence verification
- `netlify/functions/briefs.mjs` : save and load briefs
- `netlify.toml`, `package.json` : deployment settings

## Setup
1. Deploy this repository on Netlify (Import from Git).
2. Add one environment variable in Netlify: `GEMINI_API_KEY` (free key from Google AI Studio) or `ANTHROPIC_API_KEY`.
3. Optional: `GEMINI_MODEL` or `ANTHROPIC_MODEL` to choose the model.
4. Redeploy.

Without a key the app still works in basic (rule-based) mode.

## AI use
I designed the idea, workflow and checklists, tested the product and made the decisions about scope. I used Claude (an AI assistant) to help write and debug the code. The product itself calls an LLM API for its analysis.
