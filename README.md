# Date Night

A private app for two that ends the "what do you want to eat?" loop. Keep the places you love and the ones you
want to try, and let AI decide where to go tonight.

This is a ground-up rebuild of the original MERN app (still in git history before the `ai-rebuild` branch).

## What it does

- **Tonight** — pick a mood, press one button, get one place from your list with the reason and what to order.
  "Not feeling it" picks again; "We're going" logs the visit.
- **Ask** — a concierge chat that knows your whole list. It can decide for you, save places you describe, log
  visits and ratings, schedule date night, and search the web for somewhere new.
- **Places** — your catalog. Describe a place the way you'd text it and AI fills in the form, or fill it in by
  hand. Filter by status and tag. "Find somewhere new" runs a live web search matched to your taste.
- **Plan** — the countdown to your next date night, plus an AI-built itinerary around your saved places.
- **Us** — names, city, dietary notes, an AI-written taste profile, and the shared passcode.

## Stack

- Next.js 16 (App Router, Cache Components) on Vercel
- AI SDK 7 through Vercel AI Gateway — Claude Sonnet 5.5 / Haiku 5.5 first, falling back to GPT-5.2 / GPT-4.1 mini
  when the team's gateway credits don't cover Claude. Web search uses the gateway's Perplexity Search tool.
- Neon Postgres (Vercel Marketplace), plain SQL via `@neondatabase/serverless`
- Tailwind CSS 4

## Access

There are no user accounts. The first visitor sets the two names and a shared passcode; after that the passcode
is required. It is stored as a salted scrypt hash, sessions are random tokens in an httpOnly cookie, and wrong
attempts are rate-limited per address.

## Run it locally

```bash
vercel link          # once: connect this folder to the Vercel project
vercel env pull      # writes .env.local (database URL + a 12-hour AI Gateway token)
npm install
npm run dev
```

`npm run build` creates any missing database tables before building (`scripts/migrate.mjs`).

## Configuration

All optional, set as Vercel environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_MODEL_SMART` | `anthropic/claude-sonnet-5.5` | Picks, plans, chat, discovery |
| `AI_MODEL_SMART_FALLBACKS` | `openai/gpt-5.2` | Comma-separated fallbacks |
| `AI_MODEL_FAST` | `anthropic/claude-haiku-5.5` | Turning a note into a place |
| `AI_MODEL_FAST_FALLBACKS` | `openai/gpt-4.1-mini` | Comma-separated fallbacks |
| `AI_DAILY_LIMIT` | `200` | Maximum AI requests per day |

## Deploy

```bash
vercel deploy --prod
```
