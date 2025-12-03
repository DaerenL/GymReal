-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.comments (
  commentId integer NOT NULL DEFAULT nextval('"comments_commentId_seq"'::regclass),
  postId integer NOT NULL,
  userId uuid NOT NULL,
  content text NOT NULL,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT comments_pkey PRIMARY KEY (commentId),
  CONSTRAINT comments_postId_fkey FOREIGN KEY (postId) REFERENCES public.posts(postId),
  CONSTRAINT comments_userId_fkey FOREIGN KEY (userId) REFERENCES public.profiles(userId)
);
CREATE TABLE public.follows (
  followerId uuid NOT NULL,
  followingId uuid NOT NULL,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT follows_pkey PRIMARY KEY (followerId, followingId),
  CONSTRAINT follows_followerId_fkey FOREIGN KEY (followerId) REFERENCES public.profiles(userId),
  CONSTRAINT follows_followingId_fkey FOREIGN KEY (followingId) REFERENCES public.profiles(userId)
);
CREATE TABLE public.likes (
  likeId integer NOT NULL DEFAULT nextval('"likes_likeId_seq"'::regclass),
  postId integer NOT NULL,
  userId uuid NOT NULL,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT likes_pkey PRIMARY KEY (likeId),
  CONSTRAINT likes_postId_fkey FOREIGN KEY (postId) REFERENCES public.posts(postId),
  CONSTRAINT likes_userId_fkey FOREIGN KEY (userId) REFERENCES public.profiles(userId)
);
CREATE TABLE public.post_media (
  postMediaId integer NOT NULL DEFAULT nextval('"post_media_postMediaId_seq"'::regclass),
  postId integer NOT NULL,
  storagePath text NOT NULL,
  publicUrl text NOT NULL,
  width integer,
  height integer,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT post_media_pkey PRIMARY KEY (postMediaId),
  CONSTRAINT post_media_postId_fkey FOREIGN KEY (postId) REFERENCES public.posts(postId)
);
CREATE TABLE public.posts (
  postId integer NOT NULL DEFAULT nextval('"posts_postId_seq"'::regclass),
  userId uuid NOT NULL,
  postDate date NOT NULL,
  caption text,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  latitude double precision,
  longitude double precision,
  locationName text,
  CONSTRAINT posts_pkey PRIMARY KEY (postId),
  CONSTRAINT posts_userId_fkey FOREIGN KEY (userId) REFERENCES public.profiles(userId)
);
CREATE TABLE public.profiles (
  userId uuid NOT NULL,
  username text NOT NULL UNIQUE,
  displayName text,
  bio text,
  avatarUrl text,
  isPrivate boolean DEFAULT false,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT profiles_pkey PRIMARY KEY (userId),
  CONSTRAINT profiles_userId_fkey FOREIGN KEY (userId) REFERENCES auth.users(id)
);
CREATE TABLE public.streaks (
  userId uuid NOT NULL,
  currentStreak integer DEFAULT 0,
  longestStreak integer DEFAULT 0,
  lastPostDate date,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT streaks_pkey PRIMARY KEY (userId),
  CONSTRAINT streaks_userId_fkey FOREIGN KEY (userId) REFERENCES auth.users(id)
);
CREATE TABLE public.workout_categories (
  categoryId integer NOT NULL DEFAULT nextval('"workout_categories_categoryId_seq"'::regclass),
  userId uuid NOT NULL,
  name text NOT NULL,
  emoji text,
  color text,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT workout_categories_pkey PRIMARY KEY (categoryId),
  CONSTRAINT workout_categories_userId_fkey FOREIGN KEY (userId) REFERENCES auth.users(id)
);
CREATE TABLE public.workout_log_sets (
  setId integer NOT NULL DEFAULT nextval('"workout_log_sets_setId_seq"'::regclass),
  logId integer NOT NULL,
  setNumber integer NOT NULL CHECK ("setNumber" > 0),
  reps integer,
  weight numeric,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT workout_log_sets_pkey PRIMARY KEY (setId),
  CONSTRAINT workout_log_sets_logId_fkey FOREIGN KEY (logId) REFERENCES public.workout_logs(logId)
);
CREATE TABLE public.workout_logs (
  logId integer NOT NULL DEFAULT nextval('"workout_logs_logId_seq"'::regclass),
  userId uuid NOT NULL,
  workoutId integer NOT NULL,
  logDate date NOT NULL,
  time integer,
  distance numeric,
  rpe integer CHECK (rpe >= 1 AND rpe <= 10),
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT workout_logs_pkey PRIMARY KEY (logId),
  CONSTRAINT workout_logs_userId_fkey FOREIGN KEY (userId) REFERENCES auth.users(id),
  CONSTRAINT workout_logs_workoutId_fkey FOREIGN KEY (workoutId) REFERENCES public.workouts(workoutId)
);
CREATE TABLE public.workouts (
  workoutId integer NOT NULL DEFAULT nextval('"workouts_workoutId_seq"'::regclass),
  categoryId integer NOT NULL,
  name text NOT NULL,
  notes text,
  isFavorite boolean DEFAULT false,
  trackSets boolean DEFAULT true,
  trackReps boolean DEFAULT true,
  trackWeight boolean DEFAULT true,
  trackTime boolean DEFAULT false,
  trackDistance boolean DEFAULT false,
  trackRPE boolean DEFAULT false,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT workouts_pkey PRIMARY KEY (workoutId),
  CONSTRAINT workouts_categoryId_fkey FOREIGN KEY (categoryId) REFERENCES public.workout_categories(categoryId)
);

-- Spotify Integration Tables
CREATE TABLE public.spotify_connections (
  userId uuid NOT NULL,
  spotifyUserId text NOT NULL,
  accessToken text NOT NULL,
  refreshToken text NOT NULL,
  tokenExpiresAt timestamp with time zone NOT NULL,
  isActive boolean DEFAULT true,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT spotify_connections_pkey PRIMARY KEY (userId),
  CONSTRAINT spotify_connections_userId_fkey FOREIGN KEY (userId) REFERENCES auth.users(id)
);

CREATE TABLE public.spotify_playlists (
  playlistId integer NOT NULL DEFAULT nextval('"spotify_playlists_playlistId_seq"'::regclass),
  userId uuid NOT NULL,
  spotifyPlaylistId text NOT NULL,
  name text NOT NULL,
  imageUrl text,
  trackCount integer,
  isFavorite boolean DEFAULT false,
  createdAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedAt timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT spotify_playlists_pkey PRIMARY KEY (playlistId),
  CONSTRAINT spotify_playlists_userId_fkey FOREIGN KEY (userId) REFERENCES auth.users(id),
  CONSTRAINT spotify_playlists_user_playlist_unique UNIQUE (userId, spotifyPlaylistId)
);

-- Add Spotify track columns to posts (optional)
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS spotifyTrackId text;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS spotifyTrackName text;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS spotifyArtistName text;