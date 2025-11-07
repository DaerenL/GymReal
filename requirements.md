# Gym Accountability App — Requirements (MVP)

## 1. Overview

A mobile-first social fitness app inspired by BeReal.

- Users post one workout photo per day to unlock friends' posts
- View the daily feed, like, comment, and track consistency through streaks
- Built with React + Supabase (PostgreSQL)

---

## 2. Core Objectives

- Create a simple daily accountability loop: **post → unlock → interact**
- Encourage fitness consistency through streaks and community
- Keep design minimal, clean, and mobile-focused
- Use Supabase Auth, Postgres, and Supabase Storage

---

## 3. MVP Features

| Feature | Description |
|---------|-------------|
| **User Auth** | Supabase Auth (email/password). Cursor does not implement custom auth logic. |
| **Profiles** | Each user has a `username`, `displayName`, `bio`, `avatarUrl`, `isPrivate`. Editable in-app. |
| **Daily Post** | User can create one post per day with a photo and optional caption. |
| **Feed (Locked/Unlocked)** | Feed is locked until the user posts; after posting, today's friend posts are visible. |
| **Follow System** | Follow/unfollow other users. Private accounts require approval. |
| **Likes** | Users can like/unlike a post once; toggle on/off. |
| **Comments** | Users can comment on a post. Post owners can delete comments. |
| **Streaks** | Tracks consecutive posting days; shown on profile. |
| **Profile Page** | Shows user info, streaks, and grid of past posts. |
| **Basic Notifications** | New comment, like, or follow (for later expansion). |

---

## 4. Database Schema (Supabase / PostgreSQL)

See `database_schema.sql` for the complete SQL schema. Cursor should assume these tables exist:

### profiles

- `userId` (uuid) → from Supabase Auth (PRIMARY KEY)
- `username` (varchar, UNIQUE), `displayName`, `bio`, `avatarUrl`, `isPrivate`
- `createdAt`, `updatedAt`

### follows

- `followerId` (uuid), `followingId` (uuid), `createdAt`
- Composite PRIMARY KEY (followerId, followingId)

### posts

- `postId` (serial, PRIMARY KEY)
- `userId` (uuid), `postDate` (date), `caption`
- `createdAt`, `updatedAt`
- UNIQUE constraint on (userId, postDate) — one post per user per day

### post_media

- `postMediaId` (serial, PRIMARY KEY)
- `postId` (int), `storagePath`, `publicUrl`, `width`, `height`
- `createdAt`

### likes

- `likeId` (serial, PRIMARY KEY)
- `postId` (int), `userId` (uuid), `createdAt`
- UNIQUE constraint on (postId, userId) — one like per user per post

### comments

- `commentId` (serial, PRIMARY KEY)
- `postId` (int), `userId` (uuid), `content`
- `createdAt`

### streaks

- `userId` (uuid, PRIMARY KEY)
- `currentStreak` (int), `longestStreak` (int), `lastPostDate` (date)
- `updatedAt`

---

## 5. Frontend Guidelines

### Stack

- Built with **React (TypeScript)** and **TailwindCSS**
- Use **mobile-first design** (390px width viewport)
- Include a **bottom navigation bar**: Feed / Capture / Profile

### Post Card Structure

Each post card = image + username + caption + likes/comments bar

### Data Access

- Use Supabase SDK for data fetches and uploads

### Component Structure

```
/components          → reusable UI
/pages or /routes    → major screens (Feed, Capture, Profile)
/lib/supabase.ts     → Supabase client
```

---

## 6. Backend Integration

### CRUD Operations

- All CRUD uses Supabase JS client
- Cursor should use async functions like `supabase.from('posts').insert(...)`

### Services

- **Auth**: Supabase handles sessions
- **Storage**: Use `post-images` bucket for photo uploads
- **Realtime**: Optional for feed updates and comments

---

## 7. Non-Functional Requirements

| Requirement | Specification |
|-------------|----------------|
| **Performance** | Feed loads <2s, uploads <5s |
| **Security** | Row-level security (RLS) on all tables |
| **Scalability** | Support thousands of users without redesign |
| **Privacy** | Private profiles hide posts from non-followers |
| **Reliability** | Handle offline upload retries gracefully |

---

## 8. Future (Out of Scope for MVP)

These are not implemented yet but can be referenced:

- Inactivity reminders (FR-14)
- AI workout suggestions (FR-22)
- Gym management (FR-19)
- Admin moderation & announcements (FR-15–17)
- Challenge/goal system
- Spotify/music integration

---

## 9. Development Notes

### Assumptions

- Cursor should assume Supabase + React environment
- Use hooks and context for session state (`useUser`, `useSession`)

### Code Standards

- Code must be **modular**: no monolithic components
- Keep all UI elements consistent with **dark, clean design**
- Focus on **Feed, Capture, and Profile** as the main navigation loop

---

## 10. Success Criteria

- [ ] User can register/login, post photo, unlock feed
- [ ] Friends' posts appear after posting
- [ ] Likes and comments persist in database
- [ ] Streak updates automatically
- [ ] Feed and profile render cleanly on mobile layout
