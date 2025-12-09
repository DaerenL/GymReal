# Setup Spotify Database Table

## Quick Setup Instructions

You need to create the `spotify_connections` table in your Supabase database. Follow these steps:

### Step 1: Open Supabase SQL Editor

1. Go to your Supabase project dashboard: https://app.supabase.com
2. Click on **SQL Editor** in the left sidebar
3. Click **New Query**

### Step 2: Run the SQL Script

Copy and paste the entire SQL script below into the SQL Editor, then click **Run** (or press `Ctrl+Enter`):

```sql
-- Spotify Integration Database Schema
-- Creates the spotify_connections table and necessary policies

-- Spotify Connections table
-- Stores encrypted Spotify OAuth tokens for each user
CREATE TABLE IF NOT EXISTS spotify_connections (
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

-- Spotify Playlists table (optional, for future use)
CREATE TABLE IF NOT EXISTS spotify_playlists (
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

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_spotify_connections_user ON spotify_connections("userId");
CREATE INDEX IF NOT EXISTS idx_spotify_playlists_user ON spotify_playlists("userId");
CREATE INDEX IF NOT EXISTS idx_spotify_playlists_favorite ON spotify_playlists("userId", "isFavorite") WHERE "isFavorite" = true;

-- RLS Policies (Row Level Security)
-- Enable RLS on new tables
ALTER TABLE spotify_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE spotify_playlists ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own spotify connection" ON spotify_connections;
DROP POLICY IF EXISTS "Users can insert own spotify connection" ON spotify_connections;
DROP POLICY IF EXISTS "Users can update own spotify connection" ON spotify_connections;
DROP POLICY IF EXISTS "Users can delete own spotify connection" ON spotify_connections;
DROP POLICY IF EXISTS "Users can view own playlists" ON spotify_playlists;
DROP POLICY IF EXISTS "Users can insert own playlists" ON spotify_playlists;
DROP POLICY IF EXISTS "Users can update own playlists" ON spotify_playlists;
DROP POLICY IF EXISTS "Users can delete own playlists" ON spotify_playlists;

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
```

### Step 3: Verify the Table Was Created

After running the SQL, verify the table exists:

1. In Supabase dashboard, go to **Table Editor** (left sidebar)
2. Look for `spotify_connections` in the list of tables
3. You should see columns: userId, spotifyUserId, accessToken, refreshToken, tokenExpiresAt, isActive, createdAt, updatedAt

### Step 4: Test the Connection

After creating the table, try connecting Spotify again:
1. Go to your profile page
2. Click "Connect Spotify"
3. Accept on Spotify's page
4. Check if it redirects back and shows "Spotify Connected"

## Troubleshooting

If you get errors when running the SQL:

1. **"relation already exists"** - The table already exists, which is fine! You can skip creating it.
2. **"permission denied"** - Make sure you're using the SQL Editor with proper permissions
3. **"foreign key constraint"** - Make sure the `auth.users` table exists (it should by default in Supabase)

## Important Note

The RLS policies allow users to manage their own connections, but the callback route uses the **service role key** which bypasses RLS. This is intentional and correct - the service role key is needed for server-side operations.


