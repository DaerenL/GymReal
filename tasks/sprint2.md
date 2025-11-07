# Sprint 2 — Daily Post & Unlock Feed

**Duration:** Week 2  
**Goal:** Implement the core loop — post once per day to unlock today's feed

## Overview

Deliver the "BeReal-like" mechanic: locked feed before posting; unlocked feed after posting. Build minimal capture, upload, and feed queries.

## Tasks

### 1) Capture & Post (Frontend) (Priority: Critical)

- [ ] /features/capture/CapturePage.tsx: image input (camera placeholder), caption input, Post button
- [ ] Upload to post-images/ → create posts (with post_date=utc_today) → create post_media row
- [ ] On success, navigate to /feed and show toast "Feed unlocked"

### 2) Feed Logic (Frontend) (Priority: Critical)

- [ ] Helper hasPostedToday(userId) (queries posts for utc_today)
- [ ] /features/feed/FeedPage.tsx shows:
  - [ ] Locked state: blurred placeholders + CTA "Post to unlock"
  - [ ] Unlocked state: list of friends' posts for today (join first post_media)
- [ ] PostCard component: avatar, username, time-ago, image, caption

### 3) Data Helpers (Frontend) (Priority: High)

- [ ] getFriendsIds(userId) from follows
- [ ] getTodaysPostsForFriends(userId) (friends + post_date=utc_today + media url)
- [ ] utcTodayDateString(), toTimeAgo(ts)

### 4) Guardrails (Priority: Medium)

- [ ] Gracefully handle "attempt second post same day" (UI error)
- [ ] Skeleton loaders for feed and capture submit

## Acceptance Criteria

- [ ] Before posting, feed is locked; after posting, feed unlocks
- [ ] Friends' today posts render with images and captions
- [ ] Error UI for duplicate post in same day

## Success Metrics

- [ ] Post+upload completes < 5s on an average test image
- [ ] Feed switches from locked → unlocked without full reload
