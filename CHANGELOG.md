# Changelog

## [1.0.0] - 2026-12-11
### Added
- Rebuilt SSE Periodic Table as a full-stack Next.js 15 + Tailwind CSS v4 + MongoDB application (`sse-science-web`).
- Added dedicated `/elements/[id]` routes supporting symbol, atomic number, or name lookups with animated Bohr shell models, interactive Aufbau/Hund's Rule orbital filling, clickable 4 quantum numbers `(n, l, m_l, m_s)`, magnetism calculations, discovery history, natural occurrence, uses, and a temperature state simulator.
- Added Property Heatmap overlays and a live Whole-Table Temperature Simulator on the main Periodic Table (`/`).
- Added `/mnemonics` with 14 seeded Hinglish & English memory tricks and an interactive Recall Mode.
- Added SSE Accounts OAuth 2.1 PKCE login (`/sign-in`), `/quiz` Random Quiz Generator with XP & MongoDB attempt history, `/compare` side-by-side Element Comparator, and `/admin` MongoDB Elements & Mnemonics Editor.
