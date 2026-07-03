# Kaira AI

**An AI Search & Strategy Platform for Modern Marketers.** Kaira helps brands get discovered, cited, and chosen by AI assistants (ChatGPT, Perplexity, Google AI Overviews). It generates complete, ready-to-publish marketing assets — full deliverables, one click.

> One Task → One Click → One Complete Deliverable → Ready to Publish

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | TanStack Start (React 19) |
| Styling | Tailwind v4 + `tw-animate-css` |
| Backend | Supabase (Auth, PostgreSQL, Edge Functions) |
| AI | Gemini Flash |
| Build | Vite + Bun |

## Getting Started

Prerequisites: [Bun](https://bun.sh) (or Node 18+) installed.

```bash
# 1. Install dependencies
bun install

# 2. Configure environment
cp .env.example .env
# then fill in your Supabase values in .env

# 3. Run the dev server
bun run dev
```

The app runs locally at the URL printed in the terminal (typically http://localhost:3000).

## Scripts

| Command | Purpose |
|---|---|
| `bun run dev` | Start the dev server |
| `bun run build` | Production build |
| `bun run preview` | Preview the production build |
| `bun run lint` | Run ESLint |
| `bun run format` | Format with Prettier |

## Environment Variables

Copy `.env.example` to `.env` and provide your own Supabase project values. **Never commit `.env`** — it is gitignored.

## Notes

This project is connected to [Lovable](https://lovable.dev). Avoid rewriting published git history (force-push, rebase, amend, squash on the connected branch), as it rewrites history on Lovable's side.
