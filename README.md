# SSE Science — Periodic Table, Quantum Lab, Mnemonics & Quiz Platform

Full-stack **Next.js 15 + React 19 + Tailwind CSS v4 + MongoDB + SSE Accounts OAuth 2.1 PKCE** chemistry platform for exploring all 118 elements, subshell orbital filling, quantum numbers (n, l, m_l, m_s), mnemonics, and random quizzes.

## Features
- **Interactive Dark Neon Periodic Table (`/`)**: Search by symbol/name/Z/ore/discovery place, Block (`s/p/d/f`) & State filters, **Aufbau Exceptions (20)** highlight, **Property Heatmap** (Electronegativity, Ionization Energy, Atomic Radius, Melting Point), and a **Live Whole-Table Temperature Simulator (`0 K – 6500 K`)**.
- **Dedicated Element Detail Pages (`/elements/[id]`)**: Works with chemical symbol (`/elements/Fe`), atomic number (`/elements/26`), or name (`/elements/iron`). Includes live animated Bohr rings, step-by-step Aufbau + Hund's Rule orbital box filling, clickable **4 Quantum Numbers (`n, l, m_l, m_s`)**, spin-only magnetic moment, discovery history & natural ores, physical properties, and group mnemonics.
- **Mnemonics Hub (`/mnemonics`)**: Complete Hinglish (JEE/NEET classics) & English mnemonics for all groups, transition series, f-block, and Aufbau exceptions with an interactive **Recall Practice Mode**.
- **Random Quiz Arena (`/quiz`)**: Sign in with SSE Accounts to generate customized random quizzes across 8 topics & 5 scopes, track XP, accuracy, history, and weak elements in MongoDB.
- **Element Comparator (`/compare`)**: Compare 2–3 elements side-by-side.
- **MongoDB Seeded Admin Portal (`/admin`)**: All 118 elements and 14 mnemonic groups auto-seed into MongoDB on first request (never overwriting admin edits). Admins can edit any element or mnemonic live, reset an element to default, or sync missing seeds.

## Quick Setup
1. Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`, `SESSION_SECRET`, `SSE_CLIENT_ID`, and `SSE_CLIENT_SECRET`.
2. Register `https://your-domain.vercel.app/api/auth/callback/sse` in **SSE Accounts → Developers → OAuth Apps**.
3. Run:
   ```bash
   npm install
   npm run typecheck
   npm run build
   npm run dev
   ```
