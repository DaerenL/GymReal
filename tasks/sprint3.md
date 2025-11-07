# Sprint 3 — Social Interactions (Follows, Reactions, Comments)

**Duration:** Week 3  
**Goal:** Let users follow friends, react, and comment on posts

## Overview

Add the minimum social layer to make the unlocked feed engaging.

## Tasks

### 1) Follow System (MVP UI) (Priority: High)

- [ ] Minimal "Find/Add Friend" UI: search by username
- [ ] Follow/Unfollow button on ProfileHeader when viewing others
- [ ] Ensure feed uses follows edges to pull friends' today posts

### 2) Reactions (Priority: Critical)

- [ ] ReactionBar in PostCard with 💪 🔥 ❤️ (toggle per user/post)
- [ ] Clicking same emoji again removes reaction (unique constraint behavior)
- [ ] Optimistic updates for counts

### 3) Comments (Priority: Critical)

- [ ] /features/comments/CommentsPage.tsx: post header snippet + list + composer
- [ ] Insert comment; clear input; reflect instantly (optimistic)
- [ ] Basic moderation: user can delete their own comments (UI only for MVP)

### 4) Tests (Priority: Medium)

- [ ] Unit: reaction toggle logic; comment composer clear behavior
- [ ] Integration: follow → see friend's post; react/comment flows
- [ ] E2E: two users scenario (A follows B → B posts → A posts → A sees B → A reacts/comments)

## Acceptance Criteria

- [ ] Can follow/unfollow; feed respects follow edges
- [ ] Reactions toggle and persist; comments appear and persist
- [ ] Interactions survive reload

## Success Metrics

- [ ] Reaction toggles feel instant (< 300ms perceived)
- [ ] Comments show < 500ms perceived with optimistic UI
