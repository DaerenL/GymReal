# Sprint 0 — Routing & API Map (Source of Truth)

## Frontend App Routes

- `/login` — auth screen
- `/feed` — locked/unlocked daily feed
- `/capture` — create post (upload image + caption)
- `/comments/:postId` — comments thread for a post
- `/profile/:username` — user profile with streaks and recent posts

## Supabase Tables Used

- `profiles` (userId, username, displayName, bio, avatarUrl, isPrivate, createdAt, updatedAt)
- `follows` (followerId, followingId, createdAt)
- `posts` (postId, userId, postDate, caption, createdAt, updatedAt)
- `post_media` (postMediaId, postId, storagePath, publicUrl, width, height, createdAt)
- `likes` (likeId, postId, userId, createdAt)
- `comments` (commentId, postId, userId, content, createdAt)
- `streaks` (userId, currentStreak, longestStreak, lastPostDate, updatedAt)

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
- [ ] read streaks where userId = profile.userId
- [ ] read recent posts where userId = profile.userId

**Edit profile (self) → `/profile/:username` (self only)**
- [ ] upload file to avatars/
- [ ] update profiles.avatarUrl, displayName, bio

### Follows

**Follow → profile header actions**
- [ ] insert into follows(followerId=me, followingId=user)

**Unfollow → profile header actions**
- [ ] delete from follows where (followerId=me, followingId=user)

**Friends list → feed data helpers**
- [ ] read follows where followerId=me → followingId[]

### Posts & Media

**Has posted today? → `/feed` gate**
- [ ] exists in posts where (userId=me, postDate=utc_today)

**Create post → `/capture`**
- [ ] upload to post-images/ → get publicUrl
- [ ] insert posts(userId, postDate, caption)
- [ ] insert post_media(postId, storagePath, publicUrl)

**Friends' posts for today → `/feed`**
- [ ] find friends via follows
- [ ] read posts where (userId in friends, postDate=utc_today)
- [ ] join first post_media per post for publicUrl

### Likes

**Toggle like → PostCard**
- [ ] insert or delete likes(postId, userId) (unique per user/post)
- [ ] get like count for post

### Comments

**List comments → `/comments/:postId`**
- [ ] read comments where postId=:postId order by createdAt asc

**Create comment → `/comments/:postId`**
- [ ] insert comments(postId, userId, content)

**Delete own comment (MVP) → comment item action**
- [ ] delete comments where commentId=:id AND userId=me

### Streaks

**Read → `/profile/:username`**
- [ ] read streaks where userId=profile.userId

**Update** — handled later by trigger/job (MVP can recompute client-side after posting)
