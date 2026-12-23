# Cortex

**An AI-native document intelligence platform — chat with your documents, with real citations.**

Upload PDFs, Markdown, or text files into a Space, then ask questions in plain English. Cortex retrieves the exact passages that answer your question and cites them back to the source — no hallucinated answers with no paper trail.

![Landing page](docs/screenshots/landing-light.png)

---

## Why this project exists

This is a portfolio-grade demonstration of a Retrieval-Augmented Generation (RAG) system built the way it's actually done in production in 2026: pgvector for semantic search, strict per-tenant isolation at the query layer, a graceful non-AI fallback so the app is never a dead end without an API key, and a real HNSW index — not a toy cosine-similarity loop in application code.

## Features

| | |
|---|---|
| 📄 **Document ingestion** | Upload `.txt`, `.md`, or `.pdf` files. Text is extracted, sanitized (including stripping HTML comments and other common prompt-injection vectors), and chunked with overlap before indexing. |
| 🧠 **Semantic search** | Chunks are embedded with OpenAI `text-embedding-3-small` and indexed in Postgres via `pgvector`, queried with an HNSW cosine-distance index for fast approximate nearest-neighbor search. |
| 🔍 **Lexical fallback, by design** | No `OPENAI_API_KEY`? Cortex automatically falls back to a dependency-free TF-IDF keyword search and an extractive answer composer. The app is fully functional with zero external API calls. |
| 💬 **Streaming answers with citations** | Responses stream token-by-token from OpenAI. Every answer carries structured citations back to the exact document and passage — click one to see the source excerpt. |
| 🔐 **Tenant isolation at the query layer** | Every retrieval query — vector or lexical — is scoped to the requesting user's Space at the database level. One account's documents can never surface in another's answers. |
| 🌓 **Dark mode**, conversation history, and a clean two-pane workspace. | |
| 🧪 **Tested** | Vitest unit tests for chunking, sanitization, TF-IDF ranking, and the heuristic answer composer; a Playwright e2e test that uploads a real file and verifies the cited answer end-to-end. |
| 🐳 **Containerized** | `docker-compose` brings up the app plus a `pgvector/pgvector` Postgres image with the extension pre-enabled. |
| ⚙️ **CI-gated** | GitHub Actions runs lint, typecheck, unit tests, build, and e2e tests against a real pgvector-enabled Postgres on every push. |

![Chat with citations](docs/screenshots/space-chat-light.png)

<details>
<summary>Dark mode</summary>

![Dark mode](docs/screenshots/space-chat-dark.png)
</details>

<details>
<summary>Document panel with ingestion status</summary>

![Document panel](docs/screenshots/documents-panel.png)
</details>

## Tech stack

- **Framework:** Next.js 16 (App Router, Server Actions, streaming Route Handlers), React 19, TypeScript
- **Database:** PostgreSQL + **pgvector** (HNSW index, cosine distance) via Prisma's `Unsupported` column type + raw SQL
- **AI:** OpenAI `text-embedding-3-small` for embeddings, `gpt-4o-mini` for streamed chat completions — both optional, with deterministic fallbacks
- **Auth:** Auth.js v5 (Credentials provider, JWT sessions, bcrypt)
- **PDF parsing:** `pdf-parse`
- **UI:** Tailwind CSS v4, Radix UI primitives, `lucide-react`
- **Validation:** Zod on every Server Action and Route Handler boundary
- **Testing:** Vitest (unit) + Playwright (e2e)
- **Infra:** Docker, Docker Compose, GitHub Actions

## Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React 19 UI<br/>(chat panel, streaming reader)"]
    end

    subgraph Server["Next.js 16 Server"]
        UP["Upload Server Action"]
        ING["Ingest pipeline<br/>sanitize -> chunk -> embed"]
        RET["Retrieval<br/>vector or lexical, tenant-scoped"]
        CHAT["Streaming chat<br/>Route Handler"]
    end

    PG[(PostgreSQL<br/>+ pgvector / HNSW)]
    AI[OpenAI API<br/>optional]

    UI -- "upload file" --> UP --> ING
    ING -- "write chunks + vectors" --> PG
    ING -. "batch embed" .-> AI

    UI -- "ask question" --> CHAT --> RET
    RET -- "ANN search, scoped to space" --> PG
    RET -- "chunks" --> CHAT
    CHAT -. "stream completion" .-> AI
    CHAT -- "token stream + citations" --> UI
```

Retrieval always happens twice over: first check whether the Space has any embedded chunks and an API key is available; if either is missing, or the embedding call itself fails, it transparently falls back to the lexical path. The caller never has to know which one ran — the UI just shows a "semantic search" or "keyword search" badge for transparency.

## Getting started

### Option A: Docker (fastest)

```bash
cp .env.example .env          # edit AUTH_SECRET at minimum
docker compose up -d
```

### Option B: Local development

Requires Node 22+ and a PostgreSQL instance with the `pgvector` extension available (the easiest way to get this locally is `docker compose up -d db`, which uses the `pgvector/pgvector:pg16` image).

```bash
npm install
cp .env.example .env           # set DATABASE_URL, AUTH_SECRET
npm run db:setup               # enables pgvector, pushes the schema, creates the HNSW index
npm run db:seed                # optional: creates demo@cortex.dev / demo1234 with a pre-indexed Space
npm run dev
```

Generate `AUTH_SECRET` with `npx auth secret` or `openssl rand -base64 32`.

### Enabling real AI (optional)

Without `OPENAI_API_KEY`, Cortex ingests, chunks, and answers questions using a deterministic lexical pipeline — fully functional, fully tested, zero external calls. Set `OPENAI_API_KEY` in `.env` to upgrade to real embeddings and streamed LLM answers with no code changes.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm run start` | Production build / start |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright e2e tests (requires the app + a pgvector-enabled Postgres running) |
| `npm run db:setup` | Enable pgvector, push the schema, create the HNSW index (one command, idempotent) |
| `npm run db:seed` | Create a demo account with a pre-indexed Space |
| `npm run db:studio` | Open Prisma Studio |

## Data model

`User` → `Space` → `Document` → `Chunk` (with a `pgvector` embedding column), and `Space` → `Conversation` → `Message` (with a JSON `citations` column). Every `Space`-scoped query checks `space.userId` against the authenticated session before touching `Document` or `Chunk` rows — see `src/lib/authz.ts`.

## Known trade-offs

This is a focused demonstration project, not a SaaS roadmap. Notable intentional simplifications:
- Ingestion runs synchronously within the upload request. Production-scale ingestion of large files would move this to a background job queue so uploads return immediately.
- No multi-user Spaces or document sharing — each Space belongs to exactly one account.
- The citation-streaming protocol is a simple custom text delimiter rather than a structured protocol like the Vercel AI SDK's data stream format — sufficient here, but a real product would use (or build) a typed protocol.
- The `middleware.ts` convention is used for route protection; Next.js 16 is migrating this to `proxy.ts` (currently a soft deprecation warning, not a breaking change).

## License

MIT — see [LICENSE](LICENSE).
