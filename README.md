# VYOM AI

Turning vague project requests into clear actionable project briefs.

Live demo: https://curious-syrniki-efb004.netlify.app/


Built by Tanisha Marwah (solo participant) for CodeWarriors India 2026, Round 2.

## The problem
Clients send short, unclear requests like "I need a good website". Freelancers have to guess, which causes rework, delays and scope arguments.

## What it does
Paste a client request and VYOM AI creates a draft brief with:
- the original request quoted, with concrete parts and vague words highlighted
- confirmed requirements
- unclear wording
- missing decisions
- a deliverables checklist
- prioritised questions to ask the client

Everything is editable, and the brief can be copied or downloaded.

## How to use
1. Open the live demo.
2. Paste a client request (or click an example).
3. Click "Create brief".
4. Edit the result, then copy or download it.

## How it works
The app is a single HTML file (HTML, CSS, JavaScript) with no backend.
1. The request is split into sentences.
2. The project type is detected (website, app, design, video, general).
3. Vague words (like "nice", "soon", "cheap") are found using a word list.
4. The request is checked against a checklist for that project type (deadline, budget, pages, platform and so on) using pattern matching.
5. Anything not found is marked as missing and turned into a client question.

## Run locally
Download index.html and open it in any browser.

## Round 3 plans
1. Add an AI model (LLM) for deeper understanding, with a source line for each requirement.
2. Add a reply-and-update loop so client answers update the brief.
3. Add saved briefs with a shareable link and PDF export.

## AI use
I designed the idea and workflow and tested the product. I used Claude (an AI assistant) to help write and debug the code.
