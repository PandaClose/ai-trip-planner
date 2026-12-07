# AI Trip Planner

**English** | [简体中文](./README.zh-CN.md)

A full-stack multi-step AI Agent travel planning application built with **Next.js (App Router) + React 19 + Vercel AI SDK v7 + Zod v4**. It gathers travel preferences through natural multi-turn conversation, invokes real-time weather and POI search tools, and renders structured day-by-day itinerary timelines on demand.

- **Live Demo**: [https://www.my-trip.work](https://www.my-trip.work) *(protected by a server-side access code to prevent API quota abuse)*
- **Highlights**: Multi-turn Slot Filling · Real-time QWeather Forecast · Real Amap POI & GCJ-02 Coordinates · Structured Timeline UI · Full Mobile Responsive Layout · Server-side Auth & Guardrails

![Tool Calling Showcase](docs/images/tool-calling-showcase.png)

---

## Key Features

1. **Multi-Step Tool Calling Loop**
   - **Real-time Weather (`getWeather`)**: Integrates QWeather 7-day daily forecasts so the agent balances indoor/outdoor spots and provides clothing advice.
   - **Real POI Lookup (`searchPOI`)**: Queries Amap POI v5 API for verified attractions, restaurants, hotels, ratings, and GCJ-02 coordinates—preventing hallucinated venues.
   - **On-Demand Structured Output (`createItinerary`)**: Uses a single Zod schema as the source of truth to combine free-form conversational replies (`text`) and strongly typed itinerary payloads (`tool-createItinerary`) within the same streaming endpoint.

2. **Generative UI & Multi-Turn Synchronization**
   - Clean Next.js Server/Client boundary: `TripPlannerWorkspace` lifts `useChat` and derives the latest itinerary via `useMemo` from `UIMessage.parts` in reverse order (zero redundant state syncing).
   - Interactive day-by-day timeline cards with category-specific icons (`attraction`, `food`, `transport`, `hotel`, `shopping`, `other`), daily weather banners, and automatic per-day & total budget summaries.
   - Smooth multi-turn revisions: keeps the previous itinerary visible with a subtle updating banner during regeneration (no white flash) and safely falls back to Day 1 if the total number of days shrinks.
   - Mobile-first adaptation: dual-pane desktop layout; single-screen segmented switcher (`Chat` / `Itinerary`) on mobile with unread badge indicator, one-tap jump from chat cards to the timeline, `16px` mobile inputs to prevent iOS Safari zoom, and safe-area insets.

3. **Defense-in-Depth for LLM Reliability**
   - **3-Layer Crash Prevention**: Tolerant `.nullish()` Zod schema + server-side normalization → runtime structural validation in the state extractor → defensive UI lookups (`?? other`), `Number.isFinite` budget guards (no `¥NaN`), and a local `ErrorBoundary` with `resetKey` auto-recovery.
   - **Loop Protection & Soft Tool Failures**: Every tool `execute` is wrapped in `try/catch`, returning sanitized `{ ok: false, errorCode, reason, retryable: false, suggestion }` payloads so the model informs the user honestly instead of retrying blindly. `streamText` enforces `stopWhen: isStepCount(8)` together with `prepareStep` disabling tools (`activeTools: []`) on the final step to guarantee a graceful natural-language wrap-up.

4. **Server-Side Security & Quota Protection**
   - All API keys (DeepSeek, QWeather, Amap) live strictly in server-side environment variables (zero `NEXT_PUBLIC_` exposure), with upstream error messages sanitized through a Chinese allowlist.
   - Optional server-side access gate (`ACCESS_CODE`): constant-time verification via `crypto.timingSafeEqual`, `HMAC-SHA256` signed tokens stored in `HttpOnly; SameSite=Lax; Secure` cookies, and hard `401` enforcement at the entry of `POST /api/chat`.

---

## Tech Stack

| Category | Stack |
| :--- | :--- |
| Framework & Language | Next.js 16 (App Router) · React 19 · TypeScript (`strict`) |
| Styling & UI | Tailwind CSS v4 · shadcn/ui · Lucide Icons |
| AI Orchestration & Validation | Vercel AI SDK v7 (`ai`, `@ai-sdk/react`, `@ai-sdk/deepseek`) · Zod v4 |
| External APIs | DeepSeek API · QWeather API · Amap Open Platform (Web Service) |
| Deployment & CI/CD | Vercel · GitHub Auto-Deploy · Custom Domain HTTPS |

---

## Architecture & Data Flow

```text
[Browser / React Client]                   [Next.js Node BFF (/api/chat)]              [External APIs]
TripPlannerWorkspace (useChat)
  │
  ├─► ChatPanel (User Input / Sample Prompts)
  │         │  POST /api/chat (with HttpOnly Cookie)
  │         ▼
  │                                        1. Access code verification (401 if unauthorized)
  │                                        2. streamText multi-step loop (max 8 steps)
  │                                           ├─► getWeather  ─────────────────────────► QWeather API
  │                                           ├─► searchPOI   ─────────────────────────► Amap POI v5
  │                                           └─► createItinerary (Zod + normalize) ◄──── DeepSeek
  │                                        3. prepareStep disables tools on final step
  │                                        4. UIMessageStream back to browser
  │         ◄──────────────────────────────────┘
  │
  ├─► useMemo(extractLatestItinerary) derives latest structured itinerary
  └─► ItineraryPanel (Local ErrorBoundary + Day-by-Day Timeline Cards)
```

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── status/route.ts       # Check access gate status
│   │   │   └── verify/route.ts       # Verify access code & issue HttpOnly signed cookie
│   │   └── chat/route.ts             # Streaming chat BFF (auth + multi-step tools + wrap-up)
│   ├── layout.tsx                    # Root layout & mobile viewport configuration
│   └── page.tsx                      # Server Component shell
├── components/
│   ├── chat/                         # Chat panel, empty state, message stream, tool cards, access bar
│   ├── itinerary/                    # Itinerary panel, timeline cards, empty state guide
│   ├── layout/                       # Top header
│   ├── ui/                           # shadcn/ui primitives & local ErrorBoundary
│   └── workspace/                    # TripPlannerWorkspace (dual-pane + mobile tab switcher)
└── lib/
    ├── ai/                           # Model factory, prompts, tools, error sanitizer, state extractor
    ├── auth/                         # ACCESS_CODE HMAC signing & verification
    ├── itinerary/                    # Category icon & badge metadata map
    ├── schemas/                      # Itinerary Zod schema & inferred TypeScript types
    └── services/                     # QWeather & Amap server-side API clients
```

---

## Getting Started

### 1. Prerequisites
- Node.js `>= 22`
- npm or pnpm

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Server Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials (**never commit `.env.local`**):

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DEEPSEEK_API_KEY` | Yes | DeepSeek API key (server-side only) |
| `AMAP_WEB_SERVICE_KEY` | Yes | Amap Web Service key for POI search |
| `QWEATHER_API_KEY` | Yes | QWeather API key |
| `QWEATHER_API_HOST` | Yes | Dedicated QWeather API host |
| `ACCESS_CODE` | Optional | Access gate code(s), comma-separated (e.g., `code1,code2`). Leave empty to disable locally. |

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Roadmap

- [ ] Integrate Amap Web JS API to render GCJ-02 markers & route polylines with bidirectional timeline linking
- [ ] Support itinerary export (Markdown / Image) and local conversation history persistence
- [ ] Add IP-based distributed rate limiting (Upstash Redis) for public deployments
