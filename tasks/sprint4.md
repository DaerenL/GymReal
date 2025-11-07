# Sprint 4 — Profile, Streaks & Polish

**Duration:** Week 4  
**Goal:** Make profiles meaningful; reinforce habit with streaks; harden UX

## Overview

Expose streaks and recent posts on profile; improve empty/loading/error states; finalize MVP tests.

## Tasks

### 1) Profile & Streaks (Priority: Critical)

- [ ] ProfilePage: avatar, display_name, @username, bio
- [ ] PostGrid (recent posts thumbnails, 3-col)
- [ ] Streak badge in ProfileHeader using streaks (current_streak, longest_streak)
- [ ] Simple Edit Profile (display_name, bio, avatar upload)

### 2) Polish (States & Errors) (Priority: High)

- [ ] Skeleton components for feed/profile/comments lists
- [ ] EmptyState for: locked feed, no friends, no comments
- [ ] ErrorState with retry for network failures
- [ ] Toasts for success/error across create/follow/react/comment

### 3) Final Testing & Docs (Priority: High)

- [ ] Unit: helpers (utcTodayDateString, toTimeAgo, data mappers)
- [ ] Integration: full core loop (post → unlock → comment/react)
- [ ] E2E: happy path + duplicate-post error
- [ ] Update README with run instructions and .env.example

## Acceptance Criteria

- [ ] Profile shows accurate streaks and a grid of recent posts
- [ ] App has sensible loading/empty/error states
- [ ] All high-priority tests pass locally (unit/integration/e2e)

## Success Metrics

- [ ] All critical paths < 2s perceived time (feed, profile)
- [ ] e2e suite green locally
- [ ] Zero console errors in core flows
