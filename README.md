# Kairos

### AI-Powered Learning Operating System

> Transform goals into mastery through AI-guided learning, focus, revision, and verification.

Kairos is an AI-powered learning operating system designed to help learners convert ambitious goals into structured learning journeys.

Unlike traditional note-taking or productivity tools, Kairos actively guides users through:

Goal → Roadmap → Learning Tree → Focus Session → Notes → Revision → Challenge → Mastery

---

## Why Kairos Exists

Most learners struggle not because of a lack of information, but because they lack a system.

Current tools are fragmented:

- Notes live in one app
- Tasks live in another
- Revision is manual
- AI tools answer questions but do not manage learning
- Progress is measured by completion instead of understanding

Kairos solves this by becoming a complete learning operating system.

---

## Core Features

### 🎯 Goal-Based Learning

Convert learning goals into structured roadmaps.

### 🌳 Learning Tree

Visual progression system with prerequisite-aware learning paths.

### ⏱ Focus Chamber

Dedicated execution environment for distraction-free learning.

### 📝 Notes & Doubts

Capture knowledge, confusion points, and insights during study sessions.

### 🤖 AI Tutor

Multi-model AI assistance powered by Gemini, DeepSeek, Ollama, Qwen, Kimi, and OpenAI-compatible providers.

### 🔄 Smart Revision

Retention-driven revision scheduling.

### 🏆 Adaptive Challenges

Verify understanding through active testing.

### 🧠 Mastery Engine

Tracks confidence, retention, evidence diversity, and challenge performance.

### 📈 Learning Analytics

Monitor growth, consistency, and mastery progression.

---

## Learning Workflow

```text
Goal
 ↓
Roadmap
 ↓
Learning Tree
 ↓
Focus Session
 ↓
Notes & Doubts
 ↓
AI Guidance
 ↓
Revision
 ↓
Challenge
 ↓
Mastery
```

---

# 🏛️ System Architecture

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

    UI --> NextServer
    NextServer --> Auth
    NextServer --> Limit
    NextServer --> AIRouter
    NextServer --> Engine

    Auth -.-> DB
    NextServer --> Prisma
    Prisma --> Postgres

    Engine --> Belt
    Engine --> Conf
    Engine --> Ret
    Engine --> Evid
    Engine -.-> Prisma

    AIRouter --> Gemini
    AIRouter --> DeepSeek
    AIRouter --> Ollama
    AIRouter --> Other

    NextServer --> Cloudinary
    NextServer --> SMTP
```

(Continue with your existing Folder Structure, Module Breakdown, Authentication, Deployment, and Persistence sections below.)
