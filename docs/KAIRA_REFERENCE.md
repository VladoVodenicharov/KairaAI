# Kaira — Product & Architecture Reference

> Snapshot of the codebase as of June 2026. Every section is grounded in
> actual source files. This document supersedes prior prompt history as
> the source of truth for "what Kaira does today" and "how it is built."

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Current Features](#2-current-features)
3. [AI Architecture](#3-ai-architecture)
4. [Database Overview](#4-database-overview)
5. [Frontend Architecture](#5-frontend-architecture)
6. [Backend Architecture](#6-backend-architecture)
7. [Current Technical Debt](#7-current-technical-debt)
8. [Roadmap Recommendations](#8-roadmap-recommendations)
9. [Design & UX Review](#9-design--ux-review)
10. [Product Improvement Opportunities](#10-product-improvement-opportunities)

---

## 1. Product Overview

**Kaira** positions itself as *"the AI Search & Strategy Platform for
marketers"* (`src/routes/__root.tsx`, root `<title>`). It is a calm,
editorial workspace that generates a complete 12-month marketing
strategy for a DTC / ecommerce business and then executes that strategy
as a stream of "missions" — concrete, AI-assisted units of work that
roll up into campaigns and quarterly objectives.

### What Kaira currently does

- **Generates a full marketing strategy** on the first sign-in, derived
  from a 9-step onboarding wizard. The strategy is a four-quarter
  roadmap of Pillars → Objectives → Initiatives → Tasks.
- **Recommends where to spend marketing effort** through a Marketing
  Channel Strategy (MCS) with priority, effort allocation, cadence and
  rationale per channel.
- **Turns initiatives into Campaigns**, first-class objects with a
  brief, target channels, missions grouped into Anchor / Amplify /
  Compound phases, a publishing plan and AI-generated performance
  reviews.
- **Executes work as Missions**, classified into three kinds (Content,
  Implementation, Research) each with a dedicated workspace.
- **Ships Execution Kits** (formerly "Deliverables") — production-ready
  content assets (blog posts, emails, scripts, etc.) generated inline
  with placeholders when business data is missing.
- **Explains every recommendation** through the AI Strategy Advisor,
  which attaches Why-This-Matters / Why-Now / Impact / Effort /
  Confidence / Alternatives / Skip-Cost metadata to strategic objects.
- **Tracks AI Visibility** — a plain-language score and priority list
  for how AI assistants (ChatGPT, Google AI Overviews, Gemini,
  Perplexity) are likely to surface the store.

### Target users

Solo founders and small marketing teams running DTC / ecommerce stores.
The onboarding wizard explicitly asks for *business type* with options
`DTC ecommerce`, `Marketplace`, `B2B ecommerce`, `Subscription`,
`Services + commerce`, `Other`. Maturity options span "Just starting"
to "Sophisticated" and team-size starts at "Just me" — the product is
designed for users who do not have a CMO.

### Core user journey

```
Sign up  ─►  Onboarding wizard (9 steps)
         ─►  Strategy bootstrap (AI generates 12-month roadmap + MCS + tasks + campaigns)
         ─►  Home / KPI Dashboard
              ├─ Today's Growth Mission  ──►  Mission workspace ──►  Execution Kit
              ├─ Category Health strip   ──►  Tasks list
              └─ AI Visibility hero      ──►  AI Visibility page
         ─►  Strategy page (quarterly roadmap, channel strategy, advisor)
         ─►  Campaigns page (campaign rollups with brief + performance)
```

A completed mission triggers the Workflow Engine to propose follow-up
missions (repurpose + next-mission suggestions), and every third
completion in a campaign triggers an AI performance review.

### Current navigation structure

Persistent left sidebar (`src/components/AppShell.tsx`). The `NAV`
constant is the single source of truth:

| Route            | Label         | Icon       |
| ---------------- | ------------- | ---------- |
| `/`              | Home          | Home       |
| `/strategy`      | Strategy      | Compass    |
| `/campaigns`     | Campaigns     | Megaphone  |
| `/tasks`         | All missions  | CheckSquare|
| `/ai-visibility` | AI Visibility | Sparkles   |

Below nav: a **Company chip** (business name + host) and a **Sign out**
control. Above the main column: a sticky topbar with a (decorative)
`⌘K` search input and a notifications bell — both are placeholders, no
handlers are wired.

There is **no Settings, Profile, Billing, Team, or Workspace switcher
module** in the codebase today.

---

## 2. Current Features

### 2.1 Onboarding

- **Location:** `src/routes/_authenticated/onboarding.tsx`
- **Purpose:** Collect the business profile that every downstream AI
  prompt is conditioned on.
- **Flow:** A 9-step wizard (`STEPS = ["business", "industry",
  "audience", "goals", "budget", "maturity", "competition", "ai_seo",
  "channels"]`) with hand-rolled chip + textarea inputs. The last step
  submits to `completeOnboarding`, which inserts a `businesses` row,
  then runs the **strategy bootstrap** (`buildStrategyForBusiness`),
  the **channel strategy bootstrap**
  (`buildChannelStrategyForBusiness`), and the **AI Visibility seed**.
- **AI capabilities:** Triggers the largest single AI workload in the
  product — typically 20–40 seconds of generation, masked by a full
  page `SparkOrb` animation.
- **Limitations:**
  - Loader does `getCurrentBusiness()` and redirects to `/` if any
    business exists — there is no way to re-enter onboarding or run it
    for a second business.
  - No validation beyond `canAdvance()` per step; user can submit
    with sparse fields and the AI will fall back to placeholders.
  - The `INSERT` into `businesses` is the only place in the codebase
    that bypasses `requireActiveBusiness` — a small tenancy seam.

### 2.2 Authentication

- **Location:** `src/routes/auth.tsx`, gated by
  `src/routes/_authenticated/route.tsx`.
- **Purpose:** Email + password sign-up and sign-in. Two modes toggled
  inline on a split-screen layout with a `SparkOrb` constellation hero.
- **Functionality:** Direct `supabase.auth.signUp` / `signInWithPassword`.
  After success → navigate to `/`. `__root.tsx` listens for auth state
  changes and invalidates the router + query cache.
- **Auth gate:** `_authenticated/route.tsx` uses `beforeLoad` →
  `supabase.auth.getUser()`; missing user redirects to `/auth`. The
  whole `_authenticated` subtree is `ssr: false`, so loaders run on the
  client and the bearer-token middleware (`attachSupabaseAuth`) reaches
  protected server functions.
- **Limitations:**
  - No password reset, magic link, OAuth, or email verification flow.
  - No "remember me" / multi-device session UI.

### 2.3 Home / KPI Dashboard

- **Location:** `src/routes/_authenticated/index.tsx`
- **Purpose:** A calm, scannable answer to "how is the business doing,
  and what do I do today?"
- **Functionality:**
  - **Greeting** — `Good morning, {firstName}` with a one-line context
    line naming the business.
  - **KPI Dashboard** — hero **AI Visibility** number `/100` plus a
    horizontally scrolling **Category Health strip**. Health is
    computed client-side by `computeCategoryHealth`, which weights
    each task by `impact`, subtracts up to a 30-point overdue penalty,
    and bands the result `good ≥ 70`, `warn ≥ 40`, `risk < 40`.
  - **Today's Growth Mission** — the highest-impact active task picked
    by `getDashboard`, with effort, impact, human-readable deadline
    and two CTAs (`Start now`, `See details`). A refresh icon calls
    `regenerateStrategy`.
  - **Top 3 by impact** — list of the next three active missions.
  - **WelcomeSpark** — first-visit motion sequence keyed on `userId`.
- **AI capabilities:** No AI runs from this page directly; it consumes
  outputs of the strategy bootstrap and surfaces a `regenerateStrategy`
  button.
- **Limitations:**
  - "This week" set is computed but not currently rendered.
  - No "what changed since last week" or trend deltas.
  - The topbar search and bell are non-functional.

### 2.4 Strategy

- **Location:** `src/routes/_authenticated/strategy.tsx`,
  `src/lib/strategy-bootstrap.server.ts`, `src/lib/strategy.functions.ts`.
- **Purpose:** The 12-month editorial roadmap, organised as
  **Goal → Pillar → Objective → Initiative → Task**, split across
  four **Quarters**.
- **Sections rendered:**
  1. **Strategy overview** — `goal_headline`, `goal_metric`,
     `strategy_summary`, current stage, timeline, pillar count, task
     progress. Action row: `Reassess strategy` and `Regenerate from
     scratch`.
  2. **Marketing Channel Strategy** — summary, effort-allocation bar
     across active channels, per-channel cards (priority stars,
     effort %, cadence, time-to-results, business impact,
     recommended content types), and a "Not a fit right now" block
     for deprioritised channels. Each channel can be regenerated.
  3. **Quarterly roadmap** — accordion per quarter with theme,
     narrative, expected outcomes, success metrics, and nested
     objectives → initiatives → tasks. Every node carries an
     `AdvisorPanel` (Why this matters / Why now / Impact / Effort /
     Confidence / Alternatives / Skip cost).
- **AI capabilities:** Three regeneration server fns — full strategy
  rebuild (`regenerateStrategy`), incremental reassessment
  (`reassessActiveStrategy`), channel-strategy-only refresh
  (`regenerateChannelStrategy`).
- **Limitations:**
  - No version history / diff view between regenerations.
  - Regenerate uses `window.location.reload()` after invalidating the
    cache (brute-force, but reliable).
  - No edit-in-place on pillars/objectives — they are AI-owned.

### 2.5 Marketing Channel Strategy (MCS)

- **Location:** `src/lib/channel-strategy.server.ts`,
  `marketing_channel_strategies` + `marketing_channels` tables.
- **Purpose:** Tells the user *where to focus marketing effort*.
- **Functionality:** AI ranks channels (1–5 stars), assigns an
  `effort_pct` that sums to ~100 across active channels, suggests
  `cadence` (`frequency` + `unit`), `time_to_results`, `impact_level`,
  per-channel `objective`, `rationale`, `business_impact`, and
  recommended `content_types`. Deprioritised channels are kept on
  record with a short rationale so the user can see what was rejected.
- **Integration:** Bootstrapped by the onboarding flow and used by the
  Workflow Engine to bias mission/campaign generation toward
  high-priority channels.
- **Limitations:** No tracking of actual effort spent vs. recommended,
  no benchmark data, no rebalancing alerts when effort drifts.

### 2.6 Tasks / Missions

- **List:** `src/routes/_authenticated/tasks.tsx` — flat, priority-
  ordered list with `active / completed / all` tab filter, category
  tag, effort, deadline tone and impact stars.
- **Detail:** `src/routes/_authenticated/tasks.$taskId.tsx` — the
  Execution Hub.
- **Detail layout:**
  - Strategic lineage breadcrumb (Goal → Pillar → Objective →
    Initiative → Campaign) via `MissionLineage`.
  - Kind badge (Content / Implementation / Research) + channel.
  - Deadline pill with `danger / warning / default` tone.
  - Impact, category, estimated time, difficulty.
  - "Why this matters" panel.
  - AdvisorPanel (where available).
  - **Checklist** (content + research only) — inline edit, persisted
    via `updateTaskChecklist`.
  - **Workspace by kind:** `ContentWorkspace`, `ImplementationWorkspace`,
    `ResearchWorkspace` (see 2.7).
  - **SuggestedNextActions** — repurpose + next-mission cards, gated
    behind completion or having at least one deliverable/research
    artifact.
  - **PublishingPlan** — if the task belongs to a campaign.
  - **MissionCompletion** modal — animated celebration with accept-
    suggestion shortcuts after first marking complete.
- **AI capabilities:** All three workspaces generate kind-specific
  artefacts; completion triggers suggestion generation via the
  Workflow Engine.
- **Limitations:**
  - No drag-to-reorder, no manual prioritisation, no labels/tags
    beyond the AI-assigned `category`.
  - Task `due_date` / `start_date` are AI-scheduled and only
    editable indirectly (via regeneration).

### 2.7 Task Intelligence & Workspaces

`task_kind` is classified once per task (`content` / `implementation` /
`research`) by `inferTaskKind` (`src/lib/content-formats.ts`) and stored
on the row. The detail route dispatches to one of three workspaces:

- **ContentWorkspace** (`src/components/workspaces/ContentWorkspace.tsx`)
  — wraps `DeliverableGenerator` + `DeliverableView` (Execution Kit
  generation, inline `SparkOrb` animation, no redirect). Produces an
  asset whose `kit_mode` is either `production` (filled with business
  facts) or `template` (placeholders when business data is sparse).
- **ImplementationWorkspace** — step-by-step implementation guide with
  copy-to-clipboard code/setting blocks. Backed by
  `task_guides.content` (`ImplementationGuide` JSON).
- **ResearchWorkspace** — structured discovery output (insights,
  competitor notes, opportunities). Backed by `task_research.content`
  (`ResearchInsights` JSON).

### 2.8 Execution Kits (Resources)

- **Location:** `src/lib/resources.functions.ts`,
  `src/components/DeliverableView.tsx`, `src/components/DeliverableGenerator.tsx`.
- **Purpose:** Generate production-ready marketing assets (blog post,
  email, landing page copy, ad copy, outreach, PR pitch, social post,
  video script, podcast brief, etc.) with SEO + GEO best practices,
  attached to a parent mission.
- **Modes:**
  - `production` — uses business facts directly.
  - `template` — `detectMissingInputs` flags gaps (positioning,
    audience, products), and `UNIVERSAL_FORBIDDEN_FACTS` enforces
    placeholder usage (e.g. `[INSERT_PRICING]`) so the AI never
    invents data.
- **Storage:** `resources` table, scoped by `business_id` and
  `task_id`. Editable in-place (`updateResourceContent`) and
  deletable.
- **Nav:** Resources is no longer in the sidebar — kits live *inside*
  the parent mission. The DB surface and server fns remain.

### 2.9 Campaigns

- **List:** `src/routes/_authenticated/campaigns.tsx` — grouped by
  quarter (Q1–Q4 plus Unscheduled), progress bar, channels and
  done/total counts.
- **Detail:** `src/routes/_authenticated/campaigns.$campaignId.tsx`.
  - Breadcrumb up to strategy → pillar → objective.
  - 4-up stat strip: Progress %, Completed, Remaining, Estimated
    remaining effort (h).
  - AdvisorPanel.
  - Missions grouped into **Anchor / Amplify / Compound** phases.
  - Sidebar: **Campaign brief** (key message, positioning, business
    impact, expected outcome — editable inline via
    `updateCampaignBriefFn`), target channels, and a **Performance**
    panel (`evaluateCampaignPerformanceFn`).
  - Performance review surfaces `headline`, `wins`, `gaps`,
    `missed_channels`, `next_moves`.
- **Auto-evaluation:** every third completed mission in a campaign
  triggers `evaluateCampaignPerformanceFn` automatically (see
  `workflow-engine.server.ts`).
- **Limitations:** No campaign budget tracking, no creative library
  per campaign, no calendar/timeline view.

### 2.10 AI Visibility

- **Location:** `src/routes/_authenticated/ai-visibility.tsx`,
  `getAiVisibility` in `app.functions.ts`, `ai_visibility` table.
- **Purpose:** Plain-language score `/100` plus a numbered priority
  list of improvements that influence how AI assistants surface the
  store.
- **Functionality:** Reads the latest `ai_visibility` row for the
  active business. Editorial layout — large display number,
  paragraph summary, ordered list with two-line entries.
- **Limitations:** Score is AI-estimated, not measured against real
  ChatGPT / Perplexity citations. No history, no per-query
  diagnostics, no "fix it" CTA wiring back to missions.

### 2.11 AI Strategy Advisor

- **Location:** `src/lib/advisor.server.ts`, `src/lib/advisor.shared.ts`,
  `src/components/advisor/AdvisorPanel.tsx`.
- **Purpose:** Make every strategic decision explainable in CMO
  language: **Why This Matters · Why Now · Expected Impact · Effort ·
  Confidence · Alternatives · Skip Cost**.
- **Functionality:** `advisor` is a JSONB column on `tasks`,
  `strategy_pillars`, `strategy_objectives`, `strategy_initiatives`,
  `campaigns`, and `mission_suggestions`. Generation is batched per
  object kind; `normalizeAdvisor` coerces partial AI output;
  `fallbackAdvisor` keeps the UI safe when generation fails. The panel
  has a compact summary chip (`AdvisorSummary`) and an expandable
  detailed view, used across Strategy, Campaign detail, Task detail,
  and SuggestedNextActions.

### 2.12 Workflow Engine

- **Location:** `src/lib/workflow-engine.server.ts`.
- **Purpose:** Keep marketing thinking *campaign-shaped*, not
  task-shaped. Three responsibilities:
  1. **Mission suggestions** — on completion, propose `repurpose`
     missions (the same asset rewritten for another channel) and
     `next` missions (the logical compounding step). Each suggestion
     carries channel, content_format, impact, advisor, and a `why`.
  2. **Publishing plan generation** — schedules planned assets by
     channel + date.
  3. **Campaign performance evaluation** — every 3rd mission
     completion in a campaign, generates the `performance_summary`
     JSON used by the Campaign detail Performance panel.

### 2.13 Settings / Profile / Billing

**Not implemented.** No route, no UI, no server functions. The user
cannot edit business profile fields after onboarding, change password,
manage team members, or see usage/billing.

---

## 3. AI Architecture

### 3.1 Stack

- **Provider:** Lovable AI Gateway, wrapped by
  `createLovableAiGatewayProvider` (`src/lib/ai-gateway.server.ts`).
  All calls go through `Lovable-API-Key` + `X-Lovable-AIG-SDK` and
  capture a per-call `X-Lovable-AIG-Run-ID` for observability.
- **SDK:** Vercel `ai` package (`generateText`) via
  `@ai-sdk/openai-compatible`.
- **Default model:** `google/gemini-3-flash-preview` (set everywhere
  — `ai-runner.server.ts`, `workflow-engine.server.ts`,
  `advisor.server.ts`, `channel-strategy.server.ts`,
  `strategy-bootstrap.server.ts`).
- **Output shape:** JSON-only flows extract via a local `extractJSON`
  helper that strips ```` ``` ```` fences and tolerates a single
  level of trailing commas. (Constrained-decoding `Output.object` was
  abandoned earlier due to Gemini schema brittleness.)

### 3.2 Shared AI Job Runner — `ai-runner.server.ts`

`runAIText({ jobName, system, prompt, model?, temperature?,
maxOutputTokens?, maxRetries?, throwOnTruncation? })` is the
canonical entry point. It owns:

- `LOVABLE_API_KEY` lookup
- Gateway provider construction
- `generateText` invocation
- Truncation detection (`finishReason === "length"` →
  `AITruncatedError`)
- 402 → `AICreditExhaustedError`
- 429 → `AIRateLimitedError`
- Structured `[ai-runner] <job> ok/failed model=… ms=…` logs

Three opt-in error classes are exported for callers that want to map
them to HTTP statuses.

### 3.3 Migration status (runner adoption)

| Flow                                | File                              | Uses runner? |
| ----------------------------------- | --------------------------------- | ------------ |
| `generateResource`                  | `resources.functions.ts`          | **Yes**      |
| `generatePlanWithAI` (bootstrap)    | `strategy-bootstrap.server.ts`    | No (legacy)  |
| `callGeminiJSON` (AI Visibility)    | `app.functions.ts`                | No (legacy)  |
| `generateImplementationGuide`       | `app.functions.ts`                | No (legacy)  |
| `generateResearchInsights`          | `app.functions.ts`                | No (legacy)  |
| Workflow Engine (suggestions, plan, performance) | `workflow-engine.server.ts` | No (legacy) |
| Advisor batch generation            | `advisor.server.ts`               | No (legacy)  |
| Channel Strategy                    | `channel-strategy.server.ts`      | No (legacy)  |

The same boilerplate (`callGemini` + `extractJSON` + manual key check)
is duplicated across **five** files. Migration to the runner is
intentionally incremental.

### 3.4 Flow inventory

- **Strategy bootstrap (`buildStrategyForBusiness`)** — generates the
  goal headline, summary, current stage, timeline, four quarters,
  pillars, objectives, initiatives, and the initial set of tasks.
  Schedules tasks via `quarterWindow`. Largest single AI workload;
  ~6–8k output tokens.
- **Channel strategy (`buildChannelStrategyForBusiness`)** — generates
  the ranked channel list with effort allocation and cadence.
- **AI Visibility (`callGeminiJSON` inside `getAiVisibility`)** —
  score + summary + 5–7 priorities.
- **Execution Kit (`generateResource`)** — markdown body with SEO/GEO
  best-practice prompting; switches to template mode when
  `detectMissingInputs` flags gaps; enforces
  `UNIVERSAL_FORBIDDEN_FACTS` placeholders.
- **Implementation guide (`generateImplementationGuide`)** —
  structured `ImplementationGuide` with steps, settings,
  code/snippet blocks, validation checks.
- **Research insights (`generateResearchInsights`)** — structured
  `ResearchInsights` with findings, competitor scan, opportunities.
- **Mission suggestions (`generateMissionSuggestionsFn`)** — repurpose
  + next-mission proposals, channel-aware via MCS.
- **Publishing plan (`generatePublishingPlanFn`)** — per-campaign
  schedule with channel + date.
- **Campaign performance (`evaluateCampaignPerformanceFn`)** —
  headline, wins, gaps, missed channels, next moves; auto-triggered
  every 3rd completion.
- **Advisor batch (`advisor.server.ts`)** — per-kind batched generation
  for pillars, objectives, initiatives, tasks, campaigns, suggestions.

### 3.5 Defensive normalization

Every AI output is funnelled through normalizers (`asArr`, `asStr`,
`clampInt`, `normalizeAdvisor`, `normalizeCategory`, `normalizeKind`,
`resolveContentFormat`, etc.) before being persisted or rendered.
The frontend additionally guards advisor JSON with `AdvisorPanel`'s
`coerce()` and wraps unstable sections in `SafeSection` boundaries.
This is the only reason a flaky AI call rarely takes down a page.

---

## 4. Database Overview

All tables live in the `public` schema. Every migration follows the
canonical pattern: `CREATE TABLE → GRANT → ENABLE RLS → CREATE
POLICY`. RLS is scoped to `auth.uid() = user_id` (directly or via the
parent `businesses` row).

### 4.1 Entity map

```
auth.users
  └─ profiles                   (1:1, mirrors user metadata)
  └─ businesses                 (1:N — but the app assumes "latest one wins")
       ├─ strategies            (1:N, with is_active flag)
       │    ├─ strategy_quarters       (4 per active strategy)
       │    └─ strategy_pillars
       │          └─ strategy_objectives
       │                └─ strategy_initiatives
       │                      └─ campaigns          (1:1 with initiative)
       │                            ├─ tasks        (missions)
       │                            │     ├─ task_guides        (1:1 for implementation)
       │                            │     ├─ task_research      (1:1 for research)
       │                            │     ├─ resources          (N — Execution Kits)
       │                            │     └─ mission_suggestions (N — repurpose/next)
       │                            └─ publishing_plan_items
       ├─ marketing_channel_strategies
       │     └─ marketing_channels
       ├─ ai_visibility
       └─ platform_cadence
```

### 4.2 Notable columns

- `tasks` carries the **execution surface**: `task_kind`,
  `content_format`, `channel`, `difficulty`, `estimated_time`,
  `start_date`, `due_date`, `impact`, `category`, `checklist` (jsonb),
  `advisor` (jsonb), `campaign_phase` (anchor / amplify / compound),
  `initiative_id`, `pillar_id`, `quarter`, `campaign_id`.
- `campaigns` carries the **brief surface**: `goal`, `key_message`,
  `positioning`, `business_impact`, `expected_outcome`,
  `target_channels`, `performance_summary` (jsonb),
  `last_evaluated_at`.
- `resources.kit_mode` distinguishes production vs. template output.
- `advisor` JSONB appears on pillars, objectives, initiatives, tasks,
  campaigns, and mission_suggestions.
- `strategies.is_active` allows multiple historical strategies, but
  no UI surfaces non-active strategies yet.

### 4.3 Current assumptions

- **Single active business per user.** `loadActiveBusiness` always
  returns the most recently created `businesses` row. No `is_active`
  flag, no membership table, no workspace concept.
- **One active strategy per business.** Code reads
  `is_active = true` but `reassessActiveStrategy` and
  `regenerateStrategy` reuse the same row rather than versioning.
- **One MCS per business.** Same pattern.

### 4.4 Constraints

- RLS is universal; every server function operates with the user's
  bearer token via `requireSupabaseAuth`. The Workflow Engine and
  Advisor receive that same client as their first argument.
- The Onboarding `INSERT` into `businesses` is the only DB write that
  does not flow through `requireActiveBusiness` — intentional, since
  the business does not yet exist.

---

## 5. Frontend Architecture

### 5.1 Routing

TanStack Start v1, file-based routes under `src/routes/`:

```
src/routes/
├── __root.tsx                       — shell, head meta, QueryClient, auth listener
├── auth.tsx                         — sign-in / sign-up (ssr: false)
├── _authenticated/
│   ├── route.tsx                    — auth gate (beforeLoad → redirect /auth)
│   ├── onboarding.tsx               — 9-step wizard
│   ├── index.tsx                    — Home / KPI Dashboard
│   ├── strategy.tsx                 — Strategy + MCS + quarters
│   ├── tasks.tsx                    — Missions list (also hosts <Outlet />)
│   ├── tasks.$taskId.tsx            — Mission detail / Execution Hub
│   ├── campaigns.tsx                — Campaigns list
│   ├── campaigns.$campaignId.tsx    — Campaign detail
│   └── ai-visibility.tsx            — AI Visibility report
```

Every authenticated route declares `errorComponent: RouteError`,
`pendingComponent: RoutePending`, and detail routes additionally
declare `notFoundComponent: RouteNotFound` —
`src/components/RouteBoundary.tsx` is the single source of truth.
`router.tsx` also sets `defaultErrorComponent: RouteError` as a
belt-and-braces fallback.

### 5.2 Data fetching pattern

Loaders call server functions directly:

```ts
export const Route = createFileRoute("/_authenticated/")({
  loader: async () => {
    const data = await getDashboard();
    if (!data) throw redirect({ to: "/onboarding" });
    return data;
  },
  component: HomePage,
});
```

Components consume initial loader data and pair it with TanStack
Query (`useQuery({ queryKey: […], queryFn, initialData })`) for
revalidation and mutations. Mutations call `useServerFn(...)` and on
success invalidate the query cache + `router.invalidate()`.

### 5.3 Layout shell

- `AppShell` — persistent left sidebar + topbar + centered content
  column (`max-w-[960px]`). Mobile: sidebar collapses behind a
  hamburger overlay.
- `PageHeader` — eyebrow + display title + description + optional
  action.
- `ImpactStars`, `CategoryTag` — small primitives used everywhere.

### 5.4 Domain components

| Component | Purpose |
| --- | --- |
| `AdvisorPanel`, `AdvisorSummary` | CMO-style explanations |
| `MissionLineage` | Goal → Pillar → Objective → Initiative breadcrumb |
| `ContentWorkspace` | Wraps DeliverableGenerator + DeliverableView |
| `ImplementationWorkspace` | Step-by-step setup guide UI |
| `ResearchWorkspace` | Structured research findings UI |
| `DeliverableGenerator` | Inline `SparkOrb` generation flow |
| `DeliverableView` | Markdown render + edit / delete |
| `SuggestedNextActions` | Repurpose + next-mission cards |
| `PublishingPlan` | Per-campaign schedule editor |
| `MissionCompletion` | Animated post-completion modal |
| `SparkOrb`, `KairaMark`, `WelcomeSpark` | Brand & motion |
| `RouteBoundary` (`RouteError`, `RouteNotFound`, `RoutePending`, `SafeSection`) | Boundary primitives |

`SafeSection` is the workhorse — every AI-fed module in a detail page
is wrapped in one, so an unstable advisor / workspace / suggestion
payload cannot blank a whole route.

### 5.5 Design system (`src/styles.css`)

- **Palette tokens:** Night Indigo `#1B003F` (primary), Twilight
  Purple `#4B0082` (accent), Midnight Blue `#191970` (supporting),
  Dusky Blue `#6495ED` (info/link), Lavender Haze `#E6E6FA`
  (accent-soft surface).
- **Fonts:** **Sora** (display) and **Inter** (body), loaded via
  `@fontsource/sora` and `@fontsource/inter` in `__root.tsx`.
- **Surfaces:** Light editorial — `--background: #FCFCFE`, layered
  `--surface-alt`, `--surface-hover`, `--surface-soft` for cards.
- **Sidebar:** dark anchor — `--sidebar-bg: #1B003F` with
  low-opacity dividers.
- **Status:** `--success`, `--warning`, `--danger`, plus KPI band
  tokens `--kpi-good/-warn/-risk` for the Category Health strip.
- **Motion:** `motion-fade-in`, `motion-rise`, `motion-orbit-slow`
  utilities + the `SparkOrb` component family.
- **Radius:** `0.875rem` default, with explicit xs/sm/md/lg/xl tokens.
- **No glow, no gradients in chrome** — gradients restricted to
  `--gradient-brand` on the auth hero only.

### 5.6 State management

- **Server state:** TanStack Query + TanStack Router loaders.
- **Local UI state:** plain `useState` / `useTransition`.
- **Optimistic updates:** rare; mutations rely on
  `qc.invalidateQueries()` + `router.invalidate()` for correctness.
- **No global client store** (no Zustand, Redux, Jotai).

---

## 6. Backend Architecture

All backend logic is `createServerFn` running on Cloudflare Workers
via TanStack Start, with the `requireSupabaseAuth` middleware
attaching the user's Supabase client + claims to every handler.

### 6.1 Module map

| Module | LOC | Role |
| --- | ---: | --- |
| `src/lib/app.functions.ts`         | 1,198 | Re-export barrel + most server fns: onboarding, dashboard, tasks, AI visibility, suggestions, publishing, campaigns. Pending domain split. |
| `src/lib/resources.functions.ts`   |   204 | Execution Kits (split from `app.functions.ts`). Pilot for `runAIText`. |
| `src/lib/strategy.functions.ts`    |    89 | `getActiveStrategy`, `reassessActiveStrategy`, `regenerateChannelStrategy`. |
| `src/lib/business.server.ts`       |    73 | `loadActiveBusiness`, `loadActiveBusinessId`, `requireActiveBusiness`, `NoActiveBusinessError`. Tenancy helper. |
| `src/lib/ai-runner.server.ts`      |   153 | Shared AI job runner with structured error classes. |
| `src/lib/ai-gateway.server.ts`     |    52 | Lovable AI Gateway provider construction + Run-ID capture. |
| `src/lib/strategy-bootstrap.server.ts` | 521 | Full 12-month roadmap generation + scheduling. |
| `src/lib/channel-strategy.server.ts`   | 397 | MCS generation, ranking, weighting. |
| `src/lib/workflow-engine.server.ts`    | 911 | Mission lineage, suggestions, publishing, campaign performance. |
| `src/lib/advisor.server.ts`           | 299 | Batched advisor generation for all object kinds. |
| `src/lib/advisor.shared.ts`           | 101 | Advisor type + normalizers (importable from client). |
| `src/lib/content-formats.ts`          | 592 | Channel/format taxonomy, `inferTaskKind`, `detectMissingInputs`, `UNIVERSAL_FORBIDDEN_FACTS`. |
| `src/lib/resource-types.ts`           |   — | Resource type constants + normalizer (extracted to break a circular import). |
| `src/lib/dates.ts`                    |   — | Deadline formatting + tone classifier. |
| `src/lib/markdown.tsx`                |   — | Markdown renderer for Execution Kits. |

### 6.2 Server function inventory (high level)

- **Onboarding & business:** `getCurrentBusiness`,
  `completeOnboarding`, `regenerateStrategy`.
- **Dashboard:** `getDashboard`.
- **Strategy:** `getStrategy`, `getActiveStrategy`,
  `reassessActiveStrategy`, `regenerateChannelStrategy`.
- **Tasks:** `getTasks`, `getTask`, `getTaskWorkspaceContext`,
  `updateTaskChecklist`, `setTaskStatus`, `classifyTask`,
  `getTaskGuide`, `generateImplementationGuide`, `getTaskResearch`,
  `generateResearchInsights`.
- **Resources / Execution Kits:** `generateResource`, `getResources`,
  `getTaskDeliverables`, `updateResourceContent`, `deleteResource`.
- **Workflow:** `generateMissionSuggestionsFn`, `acceptSuggestionFn`,
  `acceptAllSuggestionsFn`, `generatePublishingPlanFn`,
  `updatePublishingItemFn`, `deletePublishingItemFn`,
  `getPlatformCadenceFn`, `getCompletionImpactFn`.
- **Campaigns:** `listCampaignsFn`, `getCampaignFn`,
  `updateCampaignBriefFn`, `evaluateCampaignPerformanceFn`.
- **AI Visibility:** `getAiVisibility`.

### 6.3 Cross-cutting helpers

- `business.server.ts` removes ~15 duplicated `businesses.select()`
  blocks behind one helper.
- `extractJSON` is currently re-declared in
  `app.functions.ts`, `workflow-engine.server.ts`, `advisor.server.ts`,
  `channel-strategy.server.ts`, and `strategy-bootstrap.server.ts` —
  prime candidate to centralise alongside `ai-runner.server.ts`.

---

## 7. Current Technical Debt

### 7.1 Known limitations

1. **Single-business assumption.** `loadActiveBusiness` returns the
   latest row; no workspace switcher, no membership model. Adding a
   second business creates orphaned state across strategy/MCS/tasks.
2. **`app.functions.ts` at 1,198 LOC.** Tasks, dashboard, workflow
   wrappers, AI Visibility, campaigns, and onboarding all still live
   there. Only Resources has been split out.
3. **AI runner pilot only.** `generateResource` is the only flow on
   `runAIText`. Five other modules still duplicate `callGemini` +
   `extractJSON` + key check.
4. **No strategy versioning.** `is_active` exists in the schema but
   regeneration overwrites in place; no diff, no rollback.
5. **No edit-after-onboarding.** Business profile fields are
   read-only after the wizard. Regenerating strategy is the only
   handle.
6. **Brittle JSON paths.** Every AI flow ships its own `extractJSON`
   + bespoke normalizer. Schema drift between flows is invisible
   until something breaks at the UI edge.
7. **`window.location.reload()` after regenerate.** Strategy page
   reloads the tab rather than re-rendering — pragmatic but coarse.
8. **Topbar search and notifications are decorative.** No backing
   functionality.
9. **Resources nav removed but server fns + table remain.** No
   dead code exactly, but a vestigial surface that could mislead
   future contributors.
10. **AdvisorPanel defensive coercion** hints that AI advisor output
    is not fully reliable; a stricter schema + retry policy would be
    safer than runtime coercion.
11. **No tests.** No unit, integration, or end-to-end coverage in the
    repo. Verification is manual + smoke tests.

### 7.2 Planned refactors (already discussed)

- Multi-business workspaces (deferred from the Foundation Sprint).
- Strategy versioning (deferred from the Foundation Sprint).
- Complete the domain split of `app.functions.ts` (tasks, dashboard,
  workflow, campaigns, task-intelligence).
- Migrate the remaining six AI flows onto `runAIText`.

### 7.3 Do not modify without careful consideration

- `src/integrations/supabase/*` — auto-generated (client.ts,
  client.server.ts, auth-middleware.ts, auth-attacher.ts, types.ts).
- `src/routeTree.gen.ts` — generated by the TanStack Router plugin.
- `src/lib/business.server.ts` — touched by every protected handler;
  signature changes ripple across ~17 call sites.
- `src/lib/advisor.shared.ts` + `AdvisorPanel.tsx` — defensive
  normalization is the only thing keeping flaky AI advisor output
  from blanking strategic pages.
- `src/lib/content-formats.ts` — 592 LOC of carefully tuned
  taxonomy + `UNIVERSAL_FORBIDDEN_FACTS`; changes here affect every
  Execution Kit.
- `supabase/config.toml`, `.env`, generated migration filenames.

---

## 8. Roadmap Recommendations

Priority is ordered by *unlock value first, refactor debt second*.

### 8.1 Settings module + editable business profile  *(P0)*

- **Why now:** The product currently has no way to fix a typo in the
  business name, change goals, or update positioning. Strategy
  quality is a direct function of these fields. Adding Settings is
  cheap and removes the single most common support gap.
- **Dependencies:** None — pure CRUD over `businesses`.
- **Complexity:** Low (1–2 days).
- **Risks:** Editing business fields after generation creates
  drift; pair with a "Reassess strategy" prompt.

### 8.2 Strategy versioning + reassessment history  *(P0)*

- **Why now:** Already enabled by `strategies.is_active`. Users will
  hesitate to click "Regenerate" if it nukes the current plan.
  Versioning makes regeneration safe and unlocks a diff view.
- **Dependencies:** Strategy bootstrap must write to a new row;
  Strategy page needs a version picker.
- **Complexity:** Medium (3–4 days).
- **Risks:** Cascade rules (do tasks belong to a strategy version
  or to the business?). Recommend: tasks stay business-scoped;
  strategies snapshot the plan structure.

### 8.3 Multi-business workspaces  *(P1)*

- **Why now:** Required for agencies, multi-brand DTC operators, and
  collaboration. Should land before any sharing/team features.
- **Dependencies:** Replace `loadActiveBusiness` with explicit
  workspace context (route param or persisted cookie); add a
  switcher in the sidebar; back-fill RLS to scope by
  `workspace_membership`.
- **Complexity:** High (1–2 weeks).
- **Risks:** Wide-ranging refactor of every server fn. Best done as
  a single coordinated sprint, not piecemeal.

### 8.4 Finish the domain split + AI runner migration  *(P1)*

- **Why now:** Every new AI flow added today duplicates ~30 lines of
  boilerplate. Splitting `app.functions.ts` and consolidating on
  `runAIText` (+ a `runAIJSON` companion) pays off forever.
- **Dependencies:** None.
- **Complexity:** Medium (3–5 days, incremental).
- **Risks:** Low — barrel re-exports mean callers never need to
  change.

### 8.5 Business Audit module  *(P1)*

- **Why now:** The product *implies* it knows the business but
  never shows what it sees. A first-run audit (site crawl, content
  inventory, channel presence) would be a strong premium signal and
  feed every other AI flow with grounded data.
- **Dependencies:** Browser/fetch-based crawl (Worker-compatible);
  storage of audit findings; UI surface (likely a dedicated
  "Audit" route).
- **Complexity:** High (1–2 weeks).
- **Risks:** Crawl reliability + tenant data privacy.

### 8.6 Research & Discovery deepening  *(P2)*

- **Why now:** ResearchWorkspace exists but is shallow. Adding
  competitor monitoring, keyword tracking, and AI-citation
  monitoring turns it into a recurring reason to log in.
- **Dependencies:** Background jobs (Cloudflare Cron via
  `/api/public/*`), search APIs.
- **Complexity:** High.
- **Risks:** External API costs and quotas.

### 8.7 Strategy Review cadence  *(P2)*

- Quarterly review prompts, "what we shipped vs. what we planned"
  diff, executive summary email.
- **Dependencies:** 8.2 (versioning) + email delivery.
- **Complexity:** Medium.

### 8.8 Future AI modules  *(P3)*

- Forecasting (project revenue impact of completing the next N
  missions).
- Channel-specific analytics (connect GA4 / Shopify / Klaviyo,
  reconcile against the MCS).
- Brief co-pilot (chat-assisted edit for the campaign brief, scoped
  to a single object — not a global chat).

---

## 9. Design & UX Review

Strengths first, then opportunities.

### 9.1 Information hierarchy — Strong

Display type at 40–52px, generous eyebrows in `0.18–0.22em` tracking,
content column capped at `max-w-[960px]`. The Dashboard's three-block
rhythm (KPI hero → Category Health → Today's Mission → Top 3) reads
well at a glance.

### 9.2 Scanability — Strong

Two-line per row missions list, KPI scrolling strip, breadcrumb
lineage, eyebrow tags throughout. Numbers are `tabular-nums` — small
detail, big polish payoff.

### 9.3 Progressive disclosure — Mixed

- ✅ Quarter accordions, Advisor "Why" expanders, campaign brief
  collapsed-by-default sidebar.
- ⚠️ Mission detail page is a long vertical scroll with no in-page
  nav; consider a sticky sub-nav for very long missions.

### 9.4 Accessibility — Improvable

- ✅ ARIA labels on icon-only buttons (hamburger, refresh, close).
- ⚠️ `--foreground-muted: #5F6678` against `--background: #FCFCFE`
  is borderline at body sizes; the even lighter `--foreground-subtle:
  #8A92A5` is below 4.5:1.
- ⚠️ No visible skip-link.
- ⚠️ Focus rings rely on the `--ring` token but several custom chip
  buttons in Onboarding rely only on background change.
- ⚠️ Decorative `SparkOrb` lacks `aria-hidden` consistently.

### 9.5 Responsiveness — Adequate

- Sidebar collapses to a hamburger sheet under `md`.
- Strategy page's grids gracefully degrade.
- ⚠️ Campaign detail uses `lg:grid-cols-3` and gets cramped on
  mid-width displays; sidebar wraps under the main column awkwardly
  between `md` and `lg`.
- ⚠️ Onboarding step content has no save-and-resume; small screens
  with many chips wrap heavily.

### 9.6 Navigation — Good but flat

- Five top-level items, persistent sidebar, active state with a
  2-pixel left rail. Clean.
- ⚠️ No breadcrumbs in the topbar (only inline on Campaign detail).
- ⚠️ The decorative `⌘K` search promises functionality that doesn't
  exist — either wire it or hide it.

### 9.7 Consistency — Strong

Cards, eyebrows, button heights (`h-9` / `h-11`), and divider
treatments are uniform. The Advisor pattern reads identically across
Strategy, Campaign, and Mission pages.

### 9.8 Visual hierarchy — Strong

`font-display` (Sora) for all headlines, `tracking-[-0.02em]` to
`-0.025em` for editorial feel, accent colour reserved for primary
CTAs and eyebrows. The dashboard's 72–88px AI Visibility number is
the right "hero metric" anchor.

### 9.9 Component reuse — Strong

`AppShell`, `PageHeader`, `ImpactStars`, `CategoryTag`,
`AdvisorPanel`, `SafeSection`, `RouteBoundary`, and the workspace
family are reused consistently. shadcn primitives unchanged.

### 9.10 Empty states — Mixed

- ✅ Dashed-border + iconed empty states for Campaigns and
  SuggestedNextActions.
- ⚠️ Tasks list empty state is a single muted line.
- ⚠️ AI Visibility "no data" message points to onboarding but
  doesn't deep-link.

### 9.11 Error states — Strong

`RouteError`, `RouteNotFound`, `RoutePending`, `SafeSection` and the
root `errorComponent` cover every layer. `SafeSection` silently
swallows non-critical failures rather than crashing the parent
route.

### 9.12 Loading states — Mixed

- ✅ `RoutePending` renders a labelled placeholder.
- ✅ Inline `SparkOrb` animation during long generation.
- ⚠️ No skeletons on the dashboard / strategy page; first paint is
  abrupt for slow data.
- ⚠️ Mutations rely on `isPending` to disable a button but rarely
  show inline progress for slow AI calls (typically 2–8s).

### 9.13 Motion & interactions — Strong, restrained

`motion-fade-in`, `motion-rise`, `motion-orbit-slow`, `SparkOrb`,
`WelcomeSpark`. Used sparingly — sign-in, onboarding submit, first
visit, kit generation. No gratuitous animation on chrome.

### 9.14 Top UX improvement opportunities

1. Contrast tune-up on `--foreground-muted` / `--foreground-subtle`.
2. Skeletons on Dashboard / Strategy / Campaign Detail.
3. Hide or wire the `⌘K` search.
4. Settings module so users can fix the things the AI got wrong.
5. In-mission TOC for long workspaces.
6. Inline progress for AI mutations (current spinner is small and
   buried inside the button).

---

## 10. Product Improvement Opportunities

Themes that would move Kaira from "useful workspace" to "the calm
CMO you trust".

### 10.1 Make intelligence visible

- **Weekly CMO briefing email.** Auto-generated digest: what shipped,
  what slipped, top 3 plays for next week, one provocative
  observation. Uses existing advisor + workflow output.
- **"What changed since last week"** strip on the Dashboard — diff
  of completed missions, new suggestions, score changes.
- **Evidence-linked advisor rationales.** Show *which* business
  facts drove each Why/Why-Now claim. Builds trust and exposes
  missing data the user could fill in.

### 10.2 Compound the strategic loop

- **Strategy versioning with diff view** — see what changed between
  regenerations and accept/reject per pillar.
- **Mission graveyard.** Skipped/declined suggestions don't disappear
  silently — show a small log with the cost the Advisor estimated for
  skipping. Makes prioritisation feel deliberate.
- **Channel rebalancing alerts.** When effort actually spent (derived
  from completed missions) drifts from MCS recommendation by >15%,
  surface a gentle nudge.

### 10.3 Premium polish

- **Exportable Execution Kits.** "Copy as Markdown", "Download .docx",
  "Open in Notion". Kits already exist as Markdown — the export is
  cheap and feels generous.
- **Calendar / Gantt view** across campaigns, populated from
  `publishing_plan_items` + task `start_date` / `due_date`.
- **Per-business theme tuning.** Surface a small brand voice profile
  (a few sentences + tone toggles) and apply it to every kit prompt.
- **Saved prompts / templates** the user can lock — e.g. "Always end
  blog posts with a CTA to /shop".

### 10.4 Higher-trust AI surface

- **Show the prompt.** Hidden "View prompt" affordance on every AI
  generation. Power users want it; everyone else ignores it.
- **Retry with edits.** Inline "Regenerate with: more direct tone /
  shorter / cite competitor X" controls.
- **Citation tracking for AI Visibility.** Real measurement (where
  Perplexity / Gemini / ChatGPT actually cite the store) beats an
  AI-estimated score — even a small sample makes the page credible.

### 10.5 Operational maturity

- **Workspaces + roles** (P1 in roadmap).
- **Settings + audit log** (who regenerated the strategy and when).
- **Usage meter** for AI calls so power users feel safe leaning on
  the product.

---

*End of reference document.*