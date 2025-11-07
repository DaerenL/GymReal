# Sprint 0 — Routing & API Map (Source of Truth)

## Frontend App Routes

- `/login` — auth screen
- `/feed` — locked/unlocked daily feed
- `/capture` — create post (upload image + caption)
- `/comments/:postId` — comments thread for a post
- `/profile/:username` — user profile with streaks and recent posts

## Supabase Tables Used

- `profiles` (user_id, username, display_name, bio, avatar_url, is_private, created_at, updated_at)
- `follows` (follower_id, following_id, created_at)
- `posts` (id, user_id, post_date, caption, locked, created_at, updated_at)
- `post_media` (id, post_id, storage_path, public_url, width, height, created_at)
- `reactions` (id, post_id, user_id, emoji, created_at)
- `comments` (id, post_id, user_id, body, created_at)
- `streaks` (user_id, current_streak, longest_streak, last_post_date, updated_at)

## Storage Buckets

- `post-images/` — user post photos
- `avatars/` — profile avatars

## API Contracts (via Supabase client)

We do not run a custom REST server for MVP; all CRUD goes through Supabase client calls to the tables above. Below are the logical contracts and where they're invoked in the UI.

### Auth

- `signInWithPassword(email, password)` — `/login`
- `signUp(email, password)` — `/login`
- `getSession()` — app shell / route guards

### Profiles

**Get by username → `/profile/:username`**
- [ ] read profiles where username = :username
- [ ] read streaks where user_id = profile.user_id
- [ ] read recent posts where user_id = profile.user_id

**Edit profile (self) → `/profile/:username` (self only)**
- [ ] upload file to avatars/
- [ ] update profiles.avatar_url, display_name, bio

### Follows

**Follow → profile header actions**
- [ ] insert into follows(follower_id=me, following_id=user)

**Unfollow → profile header actions**
- [ ] delete from follows where (follower_id=me, following_id=user)

**Friends list → feed data helpers**
- [ ] read follows where follower_id=me → following_id[]

### Posts & Media

**Has posted today? → `/feed` gate**
- [ ] exists in posts where (user_id=me, post_date=utc_today)

**Create post → `/capture`**
- [ ] upload to post-images/ → get public_url
- [ ] insert posts(user_id, post_date, caption, locked=false)
- [ ] insert post_media(post_id, storage_path, public_url)

**Friends' posts for today → `/feed`**
- [ ] find friends via follows
- [ ] read posts where (user_id in friends, post_date=utc_today)
- [ ] join first post_media per post for public_url

### Reactions

**Toggle reaction → PostCard**
- [ ] insert or delete reactions(post_id, user_id, emoji) (unique per user/post/emoji)
- [ ] aggregate counts by emoji

### Comments

**List comments → `/comments/:postId`**
- [ ] read comments where post_id=:postId order by created_at asc

**Create comment → `/comments/:postId`**
- [ ] insert comments(post_id, user_id, body)

**Delete own comment (MVP) → comment item action**
- [ ] delete comments where id=:id AND user_id=me

### Streaks

**Read → `/profile/:username`**
- [ ] read streaks where user_id=profile.user_id

**Update** — handled later by trigger/job (MVP can recompute client-side after posting)
