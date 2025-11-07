# Design Document — GymReal App

## Table of Contents

1. [Principles](#principles)
2. [Architecture Overview](#architecture-overview)
3. [Data Model](#data-model)
4. [Core Flows](#core-flows)
5. [Client Data Access Patterns](#client-data-access-patterns)
6. [UI Composition](#ui-composition)
7. [State Management](#state-management)
8. [Time & Date](#time--date)
9. [Security & Privacy](#security--privacy)
10. [Storage Strategy](#storage-strategy)
11. [Navigation Flow](#navigation-flow)
12. [Error Handling & Empty States](#error-handling--empty-states)
13. [Performance Notes](#performance-notes)
14. [Environment & Config](#environment--config)
15. [Testing & Dev Notes](#testing--dev-notes)
16. [Future Hooks](#future-hooks)
17. [Glossary](#glossary)

---

## Principles

- **Mobile-first**: 390px viewport, simple, fast
- **Core loop**: One daily post unlocks today's feed
- **Thin client**: Supabase Auth, Postgres, Storage, (optional) Realtime
- **Predictable data**: Typed responses, small composable components
- **UTC persistence**: Localize only for display

---

## Architecture Overview

### Frontend

- **Stack**: React + TypeScript + Tailwind (mobile layout)
- **UI Library**: Shadcn/ui primitives where useful
- **Routing**: `/login`, `/feed`, `/capture`, `/profile/:username`, `/post/:id`, `/comments/:id`
- **State**: Light client state via React Context + hooks; server state via Supabase calls
- **Supabase client**: Singleton in `/lib/supabase.ts`

### Backend

- **Platform**: Supabase (Postgres with RLS enabled, Auth, Storage `post-images`, optional Realtime)
- **Architecture**: No custom servers for MVP (all CRUD via Supabase JS client)

### Storage

- **Bucket**: `post-images` (public or signed URLs; store `storage_path` + `public_url`)
- **Flow**: Upload from client → get URL → write `post_media`

---

## Data Model

Use the schema from `requirements.md` and `database_schema.sql`. Key relationships:

### Relationships

- `auth.users` (uuid) → `profiles.userId` (uuid) — **1:1**
- `profiles.userId` → `posts.userId` — **1:N**
- `posts.postId` → `post_media.postId` — **1:N** (MVP uses 1)
- `profiles.userId` → `likes.userId`, `comments.userId` — **1:N**
- `posts.postId` → `likes.postId`, `comments.postId` — **1:N**
- `profiles.userId` → `follows` (followerId | followingId) — **N:N edges**
- `profiles.userId` → `streaks.userId` — **1:1**

### Constraints

- **Daily uniqueness**: `(posts.userId, posts.postDate)` — enforced by UNIQUE constraint
- **Unlocked feed logic**: Viewer must have a post for `today()` to see friends' `today()` posts
- **One like per user per post**: `UNIQUE (postId, userId)` on `likes` table

---

## Core Flows

### 3.1 Post Once → Unlock Feed

**User opens app → Feed:**

1. Check `hasPostedToday` (exists post where `postDate = utc_today` for `auth.uid()`)
2. If **false** → show Locked Feed (blurred, CTA to Capture)
3. If **true** → fetch friends' posts for today

**User Capture:**

1. Take photo → upload → create `posts` (with `postDate=utc_today`) → create `post_media`
2. Update streaks (trigger/job later; for MVP can recompute client-side after insert)
3. Redirect to Feed (now unlocked)

### 3.2 Feed (Unlocked)

1. Build friends list from `follows` (where `followerId = me`)
2. Query posts for those friends with `postDate = utc_today`
3. Join first `post_media` for image URL
4. Render cards with like/comment actions

### 3.3 Like / Comment

- **Like**: Insert or delete row in `likes` (unique `(postId, userId)`)
- **Comment**: Insert into `comments`. Optionally subscribe via Realtime for new comments

### 3.4 Profile

1. Fetch `profiles` + `streaks` + recent posts grid (most recent N days)
2. If viewing own profile: show streak badge and stats; show Edit entry points later

---

## Client Data Access Patterns

**Supabase client**: `/lib/supabase.ts` exports a configured instance.

### Common Queries

(Described, not SQL)

- `hasPostedToday(userId)` → boolean: `exists(posts where userId=userId and postDate=utc_today)`
- `friends(userId)` → `followingId[]` from `follows`
- `todaysPostsForFriends(userId)` → posts for `friends(userId)` with `postDate=utc_today`, include `post_media[0]`
- `myRecentPosts(userId, limit=21)` → last 21 posts for grid
- `postLikes(postId)` → count of likes for post, check if current user liked
- `postComments(postId)` → ordered by `createdAt`

### Mutation Patterns

- **Create Post**: upload image → insert `posts` → insert `post_media`
- **Like**: upsert (insert or delete if toggling off)
- **Comment**: insert row

### Pagination

- Feed is day-scoped
- Comments paginate by `createdAt`

---

## UI Composition

### Bottom Navigation (Persistent)

**Feed | Capture | Profile**

### Screens

- `/login` — email/password
- `/feed` — locked/unlocked variants; list of post cards
- `/capture` — camera preview placeholder + caption → submit
- `/comments/:postId` — thread for a post
- `/profile/:username` — header + streak + grid

### Key Components

- **NavBarBottom** — Bottom navigation bar
- **PostCard** — avatar, username, time-ago, image, caption, actions
- **LikeButton** — Heart icon with like count (toggle on/off)
- **CommentList, CommentComposer** — Comments UI
- **ProfileHeader** — avatar, names, streak badge
- **PostGrid** — Grid of post thumbnails
- **EmptyState, ErrorState, SkeletonList** — Loading/error states

### Styling

- **Theme**: Dark theme, accent `#72E0A8`
- **Design**: Rounded `2xl`, spacing ≥ 4, tap targets ≥ 44px
- **Layout**: Safe-area padding on top/bottom

---

## State Management

### Session/User

- `useSession()` → Supabase auth session
- `useUserProfile()` → `profiles` row for current user

### Feed

- `useHasPostedToday()` → boolean
- `useTodaysFeed()` → list of friend posts w/ media URLs
- **Cache**: In memory per page; refetch on focus/pull-to-refresh

### Post Flow

- Local state for capture & caption; ephemeral upload progress

### Error/Loading

- Skeletons for feed, shimmer for buttons
- Central toasts for errors/success

---

## Time & Date

- **Persist**: `utc_today = (now UTC)::date` for `posts.postDate`
- **Display**: Localize date/time in UI only (e.g., "2h ago")
- **Day boundary**: MVP uses UTC for day uniqueness; future: store `profiles.timezone` to compute local day

---

## Security & Privacy (RLS Posture)

### Auth

- Supabase Auth only; app trusts `auth.uid()`

### RLS

- Enabled on all tables (defined outside this doc)

### Privacy Basics (MVP)

- Profiles are public for MVP; private flow can be toggled later
- Feed query filters by follows and today; locked state handled in app logic
- **Blocks (future)**: Add blocks table & policies; exclude blocked edges in queries

---

## Storage Strategy

- **Bucket**: `post-images` (public or signed)
- **Flow**: Client uploads file → receives `public_url` or generates signed URL as needed
- **Storage**: Store `storagePath` + `publicUrl` in `post_media`
- **Image sizes**: Keep original; consider client-side compression before upload

---

## Navigation Flow (Happy Path)

```
Login → Feed (locked?)
  ├─ No → CTA → Capture → Upload → Create Post → Feed (unlocked)
  └─ Yes → Feed (unlocked)
Feed → PostCard → Comments
Bottom Nav → Profile
```

---

## Error Handling & Empty States

- **Feed locked**: Show blurred placeholders + CTA: "Post to unlock"
- **No friends**: "Add friends to see posts" (MVP can hide this)
- **Upload error**: Retry & report options
- **Network error**: Inline retry on lists

---

## Performance Notes

- Query only today's posts for feed
- Join first media item via lateral/limit=1 pattern (or fetch separately)
- Use lightweight images (webp), lazy-load in feed
- Cache session/profile locally; avoid redundant round-trips

---

## Environment & Config

### .env Variables

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

### Configuration

- Supabase client created once in `/lib/supabase.ts`
- Storage bucket name: `post-images`

---

## Testing & Dev Notes (Lightweight)

### Manual QA

- New user → can't see feed → capture → feed unlocks → like/comment
- Create two users to validate follow/unlock rules

### Fixtures

- Small seeding script to create profiles, a few posts for today

---

## Future Hooks (Out of Scope Now)

- **Realtime**: Subscribe to posts/comments for live refresh
- **Notifications**: Notifications table + client inbox UI
- **Private accounts**: Request/approve in follows
- **Local day semantics**: Compute `postDate` using user timezone
- **Moderation**: Reports, blocks, admin tooling

---

## Glossary

- **Locked Feed**: State shown when the viewer hasn't posted today
- **Unlocked Feed**: List of friends' posts with `postDate = utc_today`
- **Streak**: Consecutive days with a `posts` row for the user
