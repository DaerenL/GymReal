# Sprint 1 — Foundation & Setup

**Duration:** Week 1  
**Goal:** Establish mobile-first UI shell, Supabase integration, and DB schema

## Overview

Set up the project so we can ship features quickly: consistent mobile layout (390px), Supabase (Auth/DB/Storage), and baseline schema (from requirements/design).

## Tasks

### 1) Project & UI Shell (Priority: Critical)

- [ ] Initialize Vite + React + TypeScript + Tailwind (dark theme, safe-area, 390px wrapper)
- [ ] Install shadcn/ui primitives (Button, Input, Card, Tabs, Dialog, Toast)
- [ ] Implement bottom nav (Feed / Capture / Profile) — safe-area aware
- [ ] Routing: /login, /feed, /capture, /profile/:username, /comments/:postId

### 2) Supabase Integration (Priority: Critical)

- [ ] /lib/supabase.ts singleton (reads VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
- [ ] Auth session handling hook (/hooks/useSessionUser.ts)
- [ ] Storage buckets: create post-images/ and avatars/ (note in README)

### 3) Database Schema (Priority: High)

(Ensure tables/columns exist in Supabase as designed; no SQL here.)

- [ ] Tables present: profiles, follows, posts, post_media, reactions, comments, streaks
- [ ] Minimal seed: a few profiles, test rows for posts + post_media

### 4) Developer Experience (Priority: Medium)

- [ ] ESLint + Prettier configs
- [ ] Vitest + React Testing Library baseline
- [ ] Playwright bootstrapped (one smoke test loading /feed)
- [ ] .env.example and setup instructions in README

## Acceptance Criteria

- [ ] App boots with mobile shell + bottom nav; routes exist and render
- [ ] Supabase client works; auth session readable
- [ ] All core tables exist in Supabase
- [ ] Basic tests run: pnpm test, pnpm e2e

## Success Metrics

- [ ] First render < 1.5s locally
- [ ] Zero console errors on route changes
- [ ] One smoke e2e passes (feed renders)
