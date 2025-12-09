-- Spotify Integration Database Schema
-- Add these tables to support Spotify integration

-- Spotify Connections table
-- Stores encrypted Spotify OAuth tokens for each user
CREATE TABLE spotify_connections (
  "userId" uuid NOT NULL,
  "spotifyUserId" text NOT NULL,
  "accessToken" text NOT NULL, -- Should be encrypted before storage
  "refreshToken" text NOT NULL, -- Should be encrypted before storage
  "tokenExpiresAt" timestamptz NOT NULL,
  "isActive" boolean DEFAULT true,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId"),
  FOREIGN KEY ("userId") REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Spotify Playlists table
-- Allows users to save/favorite their Spotify playlists for quick access
CREATE TABLE spotify_playlists (
  "playlistId" serial PRIMARY KEY,
  "userId" uuid NOT NULL,
  "spotifyPlaylistId" text NOT NULL,
  "name" text NOT NULL,
  "imageUrl" text,
  "trackCount" integer,
  "isFavorite" boolean DEFAULT false,
  "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES auth.users(id) ON DELETE CASCADE,
  UNIQUE ("userId", "spotifyPlaylistId")
);

-- Add Spotify track linking to posts (optional feature)
-- Allows users to link a song to their workout post
ALTER TABLE posts ADD COLUMN IF NOT EXISTS "spotifyTrackId" text;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS "spotifyTrackName" text;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS "spotifyArtistName" text;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_spotify_connections_user ON spotify_connections("userId");
CREATE INDEX IF NOT EXISTS idx_spotify_playlists_user ON spotify_playlists("userId");
CREATE INDEX IF NOT EXISTS idx_spotify_playlists_favorite ON spotify_playlists("userId", "isFavorite") WHERE "isFavorite" = true;

-- RLS Policies (Row Level Security)
-- Enable RLS on new tables
ALTER TABLE spotify_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE spotify_playlists ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own Spotify connection
CREATE POLICY "Users can view own spotify connection"
  ON spotify_connections
  FOR SELECT
  USING (auth.uid() = "userId");

-- Policy: Users can insert their own Spotify connection
CREATE POLICY "Users can insert own spotify connection"
  ON spotify_connections
  FOR INSERT
  WITH CHECK (auth.uid() = "userId");

-- Policy: Users can update their own Spotify connection
CREATE POLICY "Users can update own spotify connection"
  ON spotify_connections
  FOR UPDATE
  USING (auth.uid() = "userId");

-- Policy: Users can delete their own Spotify connection
CREATE POLICY "Users can delete own spotify connection"
  ON spotify_connections
  FOR DELETE
  USING (auth.uid() = "userId");

-- Policy: Users can view their own playlists
CREATE POLICY "Users can view own playlists"
  ON spotify_playlists
  FOR SELECT
  USING (auth.uid() = "userId");

-- Policy: Users can insert their own playlists
CREATE POLICY "Users can insert own playlists"
  ON spotify_playlists
  FOR INSERT
  WITH CHECK (auth.uid() = "userId");

-- Policy: Users can update their own playlists
CREATE POLICY "Users can update own playlists"
  ON spotify_playlists
  FOR UPDATE
  USING (auth.uid() = "userId");

-- Policy: Users can delete their own playlists
CREATE POLICY "Users can delete own playlists"
  ON spotify_playlists
  FOR DELETE
  USING (auth.uid() = "userId");


