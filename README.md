# Kairos — AI-Powered Learning Operating System (Architectural Audit & Discovery)

This repository houses **Kairos**, an advanced AI-powered learning operating system designed to elevate learning, note-taking, scheduling, and mastery verification using active feedback loops.

---

## 🏛️ Project Architecture

```mermaid
graph TB
    subgraph Frontend [Client Tier / UI Layer]
        UI[Next.js 15 Client App]
        Comp[Companion Character Widget]
        Dash[Dynamic Dashboard Panels]
        Timer[Focus Timer Component]
        Notes[Notes Workspace & Templates]
        Flash[Flashcards Workspace]
    end

    subgraph Backend [Application Server & Orchestration]
        NextServer[Next.js App Router / Server Actions]
        Auth[NextAuth v5 Engine]
        Limit[Rate Limiting Middleware]
        SEO[Robots.txt & Sitemaps]
    end

    subgraph DB [Persistence Layer]
        Prisma[Prisma Client / ORM]
        Postgres[(PostgreSQL Database)]
    end

    subgraph Mastery [Mastery Engine]
        Engine[Mastery Engine Core]
        Belt[Belt Policy]
        Conf[Confidence Engine]
        Ret[Retention Engine]
        Evid[Evidence Policy]
    end

    subgraph AI [AI & LLM Services]
        AIRouter[AI Router Service]
        Gemini[Gemini Provider]
        DeepSeek[DeepSeek Provider]
        Ollama[Ollama Provider]
        Other[Kimi, Qwen & OpenAI Providers]
    end

    subgraph Integration [External Services]
        Cloudinary[Cloudinary Storage]
        SMTP[Nodemailer SMTP Service]
    end

    %% Connections
    UI --> NextServer
    NextServer --> Auth
    NextServer --> Limit
    NextServer --> AIRouter
    NextServer --> Engine

    Auth -.-> DB
    NextServer --> Prisma
    Prisma --> Postgres

    %% Mastery relations
    Engine --> Belt
    Engine --> Conf
    Engine --> Ret
    Engine --> Evid
    Engine -.-> Prisma

    %% AI relations
    AIRouter --> Gemini
    AIRouter --> DeepSeek
    AIRouter --> Ollama
    AIRouter --> Other

    %% Storage & Mail
    NextServer --> Cloudinary
    NextServer --> SMTP
```

---

## 📁 Folder Structure & Module Map

The codebase is organized in a feature-first structure under the `src` folder:

- [**`src/app/`**](file:///c:/Personal/Kairos/src/app): Holds the Next.js App Router layout, root pages, global styles, and route handlers.
  - [**`(auth)/`**](<file:///c:/Personal/Kairos/src/app/(auth)>): Authentication layout containing login, signup, and onboarding pages.
  - [**`(dashboard)/`**](<file:///c:/Personal/Kairos/src/app/(dashboard)>): Dashboard layout containing core user features (AI chat, analytics, challenges, notes, settings, planning, journal, etc.).
  - [**`api/`**](file:///c:/Personal/Kairos/src/app/api): Next.js Route Handlers implementing JSON endpoints for focus timers, goals, notes, revisions, subtasks, challenges, and AI integrations.
- [**`src/features/`**](file:///c:/Personal/Kairos/src/features): Modular sub-features.
  - [**`ai/`**](file:///c:/Personal/Kairos/src/features/ai): Handles AI prompt templates, context builders, and multi-provider interfaces (Gemini, DeepSeek, Ollama, Kimi, Qwen).
  - [**`mastery/`**](file:///c:/Personal/Kairos/src/features/mastery): Contains the core logic for the Mastery Engine, including confidence algorithms, spaced retention, evidence collection, and belt ranks.
  - [**`notes/`**](file:///c:/Personal/Kairos/src/features/notes): Note-taking draft state, storage synchronization, templating, and local schema validation.
  - [**`timer/`**](file:///c:/Personal/Kairos/src/features/timer): Focus timer orchestration, service state, active timer recovery, and validations.
  - [**`notifications/`**](file:///c:/Personal/Kairos/src/features/notifications): Integrates real email delivery using Nodemailer SMTP transport.
  - [**`dashboard/`**](file:///c:/Personal/Kairos/src/features/dashboard): High-impact client UI widgets for tracking targets and user statuses.
  - [**`companion/`**](file:///c:/Personal/Kairos/src/features/companion): Core companion avatar UI and character customizations.
- [**`prisma/`**](file:///c:/Personal/Kairos/prisma): Database migrations and the schema file.
- [**`docs/`**](file:///c:/Personal/Kairos/docs): Architectural proposals, security audits, and production checklists.

---

## 🛠️ Feature Modules & Source Implementations

### 1. The Mastery Engine

Calculates conceptual understanding scores and manages the user's belt rank dynamically using:

- [**`belt-policy.ts`**](file:///c:/Personal/Kairos/src/features/mastery/belt-policy.ts): Maps evidence diversity, retention status, and confidence levels to distinct Belt colors (`white`, `yellow`, `orange`, `green`, `blue`, `purple`, `red`, `black`).
- [**`confidence-engine.ts`**](file:///c:/Personal/Kairos/src/features/mastery/confidence-engine.ts): Handles confidence decay, weighting based on challenge types, and penalty scores for repeated mistakes.
- [**`retention-engine.ts`**](file:///c:/Personal/Kairos/src/features/mastery/retention-engine.ts): Models human memory using a simplified decay formula to trigger revision checks when retention drops below threshold levels.
- [**`evidence-policy.ts`**](file:///c:/Personal/Kairos/src/features/mastery/evidence-policy.ts): Tracks different forms of evidence (recall, Feynman explanations, application challenges) and evaluates diversity checks.
- [**`mastery-engine.ts`**](file:///c:/Personal/Kairos/src/features/mastery/mastery-engine.ts): Orchestrates other modules to produce unified scores and next verification timestamps.

### 2. Focus Timer & Workspace

Enforces study blocks, measures real-time learning telemetry, and maintains active state across browser refreshes:

- [**`focus-timer.tsx`**](file:///c:/Personal/Kairos/src/features/timer/focus-timer.tsx): React implementation of the active focus tracker UI and timer controls.
- [**`recovery.ts`**](file:///c:/Personal/Kairos/src/features/timer/recovery.ts): Restores timer state from client cache or DB state in case of page reloads.
- [**`service.ts`**](file:///c:/Personal/Kairos/src/features/timer/service.ts): Handles CRUD operations and status synchronization with PostgreSQL.

### 3. AI Orchestrator & Providers

Adapts to multiple language model providers dynamically through:

- [**`ai-router.service.ts`**](file:///c:/Personal/Kairos/src/features/ai/ai-router.service.ts): Routes prompts to the preferred models based on reliability and low-latency considerations.
- [**`providers/`**](file:///c:/Personal/Kairos/src/features/ai/providers): Provides concrete API drivers for [Gemini](file:///c:/Personal/Kairos/src/features/ai/providers/gemini.provider.ts), [DeepSeek](file:///c:/Personal/Kairos/src/features/ai/providers/deepseek.provider.ts), [Ollama](file:///c:/Personal/Kairos/src/features/ai/providers/ollama.provider.ts), and OpenAI-compatible endpoints.

### 4. Email Notification

- [**`email.ts`**](file:///c:/Personal/Kairos/src/features/notifications/email.ts): Realizes SMTP notification delivery utilizing standard SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`).

---

## 🔒 Authentication & Middleware

- Authentication is powered by [**NextAuth v5**](file:///c:/Personal/Kairos/src/auth.ts) using both a `Credentials` database provider and `Google` OAuth provider.
- [**`middleware.ts`**](file:///c:/Personal/Kairos/src/middleware.ts): Protects routes like `/dashboard`, `/notes`, and `/focus` by redirecting unauthenticated users to `/login`.
- Includes a local bypass setting (`AUTH_BYPASS=true`) strictly intended for rapid local development/testing.

---

## 📦 Persistence & Deployment Configuration

- **Database**: PostgreSQL mapped through [**`schema.prisma`**](file:///c:/Personal/Kairos/prisma/schema.prisma) supporting goals, roadmaps, tasks, active focus sessions, note templates, challenge scores, and mastery evidence records.
- **Storage Provider**: Assets and uploaded attachments utilize Cloudinary endpoints.
- **Infrastructure Configuration**: Deployment targets and configurations are preconfigured for [Render](file:///c:/Personal/Kairos/render.yaml), [Railway](file:///c:/Personal/Kairos/railway.json), and [Vercel](file:///c:/Personal/Kairos/vercel.json).
