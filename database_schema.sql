-- GymReal Database Schema
-- PostgreSQL/Supabase optimized schema with proper data types

-- Streaks table
CREATE TABLE streaks (
  "userId" uuid NOT NULL,
  "currentStreak" integer DEFAULT 0,
  "longestStreak" integer DEFAULT 0,
  "lastPostDate" date,
  "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId"),
  FOREIGN KEY ("userId") REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Profiles table
CREATE TABLE profiles (
  "userId" uuid NOT NULL,
  username text UNIQUE NOT NULL,
  "displayName" text,
  bio text,
  "avatarUrl" text,
  "isPrivate" boolean DEFAULT false,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId"),
  FOREIGN KEY ("userId") REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Posts table
CREATE TABLE posts (
  "postId" serial PRIMARY KEY,
  "userId" uuid NOT NULL,
  "postDate" date NOT NULL,
  caption text,
  latitude double precision,
  longitude double precision,
  "locationName" text,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES profiles("userId") ON DELETE CASCADE,
  UNIQUE ("userId", "postDate") -- Ensures one post per user per day
);

-- Post Media table
CREATE TABLE post_media (
  "postMediaId" serial PRIMARY KEY,
  "postId" integer NOT NULL,
  "storagePath" text NOT NULL,
  "publicUrl" text NOT NULL,
  width integer,
  height integer,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("postId") REFERENCES posts("postId") ON DELETE CASCADE
);

-- Comments table
CREATE TABLE comments (
  "commentId" serial PRIMARY KEY,
  "postId" integer NOT NULL,
  "userId" uuid NOT NULL,
  content text NOT NULL,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("postId") REFERENCES posts("postId") ON DELETE CASCADE,
  FOREIGN KEY ("userId") REFERENCES profiles("userId") ON DELETE CASCADE
);

-- Follows table
CREATE TABLE follows (
  "followerId" uuid NOT NULL,
  "followingId" uuid NOT NULL,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("followerId", "followingId"),
  FOREIGN KEY ("followerId") REFERENCES profiles("userId") ON DELETE CASCADE,
  FOREIGN KEY ("followingId") REFERENCES profiles("userId") ON DELETE CASCADE,
  CHECK ("followerId" != "followingId") -- Prevent self-follows
);

-- Likes table (replaces reactions)
CREATE TABLE likes (
  "likeId" serial PRIMARY KEY,
  "postId" integer NOT NULL,
  "userId" uuid NOT NULL,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("postId") REFERENCES posts("postId") ON DELETE CASCADE,
  FOREIGN KEY ("userId") REFERENCES profiles("userId") ON DELETE CASCADE,
  UNIQUE ("postId", "userId") -- One like per user per post
);

-- Indexes for performance
CREATE INDEX idx_posts_user_date ON posts("userId", "postDate");
CREATE INDEX idx_posts_date ON posts("postDate");
CREATE INDEX idx_comments_post ON comments("postId");
CREATE INDEX idx_likes_post ON likes("postId");
CREATE INDEX idx_follows_follower ON follows("followerId");
CREATE INDEX idx_follows_following ON follows("followingId");
CREATE INDEX idx_post_media_post ON post_media("postId");