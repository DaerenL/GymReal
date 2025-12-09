# Spotify Integration Implementation Guide

This guide provides step-by-step instructions for implementing Spotify integration in the GymReal app.

## Prerequisites

1. **Spotify Developer Account**: Sign up at https://developer.spotify.com/
2. **Spotify App**: Create a new app in the Spotify Dashboard
3. **Environment Variables**: Set up required environment variables

## Step 1: Set Up Spotify App

1. Go to https://developer.spotify.com/dashboard
2. Click "Create an app"
3. Fill in:
   - App name: "GymReal"
   - App description: "Fitness social app with music integration"
   - Redirect URI: `http://localhost:3000/api/auth/spotify/callback` (for dev)
   - Website: Your app URL
4. Save your **Client ID** and **Client Secret**

## Step 2: Database Setup

Run the migration file to create the necessary tables:

```sql
-- Run database_schema_spotify.sql
```

Or manually add the tables using the Supabase SQL editor.

## Step 3: Environment Variables

Add to your `.env.local` file:

```env
# Spotify OAuth
NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=http://localhost:3000/api/auth/spotify/callback

# For production, update redirect URI:
# NEXT_PUBLIC_SPOTIFY_REDIRECT_URI=https://yourdomain.com/api/auth/spotify/callback
```

## Step 4: Install Dependencies

```bash
npm install @spotify/web-api-ts-sdk
# or use native fetch if you prefer
```

For Web Playback SDK, you'll load it dynamically (see implementation below).

## Step 5: Create API Routes

### `/app/api/auth/spotify/connect/route.ts`

```typescript
import { NextResponse } from 'next/server'

const SPOTIFY_CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID
const REDIRECT_URI = process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI

export async function GET() {
  const scopes = [
    'user-read-private',
    'user-read-email',
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
    'playlist-read-private',
    'playlist-read-collaborative',
  ].join(' ')

  const authUrl = `https://accounts.spotify.com/authorize?` +
    `client_id=${SPOTIFY_CLIENT_ID}&` +
    `response_type=code&` +
    `redirect_uri=${encodeURIComponent(REDIRECT_URI!)}&` +
    `scope=${encodeURIComponent(scopes)}`

  return NextResponse.redirect(authUrl)
}
```

### `/app/api/auth/spotify/callback/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const SPOTIFY_CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET
const REDIRECT_URI = process.env.NEXT_PUBLIC_SPOTIFY_REDIRECT_URI
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const state = searchParams.get('state') // Could include userId

  if (error) {
    return NextResponse.redirect(
      new URL(`/profile?spotify_error=${error}`, request.url)
    )
  }

  if (!code) {
    return NextResponse.redirect(
      new URL('/profile?spotify_error=no_code', request.url)
    )
  }

  try {
    // Exchange code for tokens
    const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(
          `${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`
        ).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI!,
      }),
    })

    const tokens = await tokenResponse.json()

    if (!tokenResponse.ok) {
      throw new Error(tokens.error || 'Token exchange failed')
    }

    // Get user info from Spotify
    const userResponse = await fetch('https://api.spotify.com/v1/me', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    })

    const spotifyUser = await userResponse.json()

    // TODO: Get userId from session/cookie
    // For now, you'll need to pass it via state parameter or session
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_KEY!)
    
    // Get current user from session (you'll need to implement session handling)
    // This is a placeholder - implement proper session management
    const userId = state // Or get from session

    if (!userId) {
      return NextResponse.redirect(
        new URL('/profile?spotify_error=no_user', request.url)
      )
    }

    // Calculate token expiry
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000)

    // Store connection in database
    // NOTE: Encrypt tokens before storing in production!
    const { error: dbError } = await supabase
      .from('spotify_connections')
      .upsert({
        userId: userId,
        spotifyUserId: spotifyUser.id,
        accessToken: tokens.access_token, // Encrypt this!
        refreshToken: tokens.refresh_token, // Encrypt this!
        tokenExpiresAt: expiresAt.toISOString(),
        isActive: true,
        updatedAt: new Date().toISOString(),
      }, {
        onConflict: 'userId'
      })

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.redirect(
        new URL('/profile?spotify_error=db_error', request.url)
      )
    }

    return NextResponse.redirect(
      new URL('/profile?spotify_connected=true', request.url)
    )
  } catch (err) {
    console.error('Spotify callback error:', err)
    return NextResponse.redirect(
      new URL('/profile?spotify_error=unknown', request.url)
    )
  }
}
```

## Step 6: Create Spotify Service

### `/lib/spotify.ts`

```typescript
import { supabase } from './supabase'

export interface SpotifyConnection {
  userId: string
  spotifyUserId: string
  accessToken: string
  refreshToken: string
  tokenExpiresAt: string
  isActive: boolean
}

export async function getSpotifyConnection(
  userId: string
): Promise<SpotifyConnection | null> {
  const { data, error } = await supabase
    .from('spotify_connections')
    .select('*')
    .eq('userId', userId)
    .eq('isActive', true)
    .single()

  if (error || !data) return null

  // Decrypt tokens if encrypted
  return data as SpotifyConnection
}

export async function refreshSpotifyToken(
  userId: string
): Promise<string | null> {
  const connection = await getSpotifyConnection(userId)
  if (!connection) return null

  // Check if token needs refresh
  const expiresAt = new Date(connection.tokenExpiresAt)
  if (expiresAt > new Date()) {
    return connection.accessToken // Still valid
  }

  // Refresh token via API route
  const response = await fetch('/api/spotify/refresh-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  })

  const { accessToken } = await response.json()
  return accessToken
}
```

## Step 7: Create React Hook

### `/hooks/use-spotify.ts`

```typescript
import { useState, useEffect } from 'react'
import { useSession } from './use-session' // Your session hook

export function useSpotify() {
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const session = useSession()

  useEffect(() => {
    async function checkConnection() {
      if (!session?.user) {
        setIsLoading(false)
        return
      }

      // Check if user has Spotify connection
      const response = await fetch(`/api/spotify/status?userId=${session.user.id}`)
      const { connected } = await response.json()
      setIsConnected(connected)
      setIsLoading(false)
    }

    checkConnection()
  }, [session])

  const connect = () => {
    window.location.href = '/api/auth/spotify/connect'
  }

  const disconnect = async () => {
    // Implement disconnect
  }

  return {
    isConnected,
    isLoading,
    connect,
    disconnect,
  }
}
```

## Step 8: Create UI Components

### `/components/spotify-connect-button.tsx`

```typescript
'use client'

import { Button } from '@/components/ui/button'
import { useSpotify } from '@/hooks/use-spotify'
import { Music } from 'lucide-react'

export function SpotifyConnectButton() {
  const { isConnected, isLoading, connect } = useSpotify()

  if (isLoading) {
    return <Button disabled>Loading...</Button>
  }

  if (isConnected) {
    return (
      <Button variant="outline" disabled>
        <Music className="mr-2" size={16} />
        Spotify Connected
      </Button>
    )
  }

  return (
    <Button onClick={connect}>
      <Music className="mr-2" size={16} />
      Connect Spotify
    </Button>
  )
}
```

## Step 9: Integration Points

### Add to Profile Screen

```typescript
import { SpotifyConnectButton } from '@/components/spotify-connect-button'

// In your profile component:
<SpotifyConnectButton />
```

### Add to Workout Screen

```typescript
import { MusicPlayer } from '@/components/music-player'

// In your workout component:
{isConnected && <MusicPlayer />}
```

## Security Considerations

⚠️ **IMPORTANT**: 

1. **Encrypt Tokens**: Never store tokens in plain text. Use Supabase Vault or encrypt before storing.
2. **Server-Side Proxy**: Don't expose tokens to client. Use API routes to proxy Spotify API calls.
3. **Token Refresh**: Implement automatic token refresh before expiry.
4. **HTTPS Only**: Always use HTTPS in production.

## Testing

1. Test OAuth flow end-to-end
2. Test token refresh
3. Test playback (requires Spotify Premium for Web Playback SDK)
4. Test error handling (expired tokens, revoked access, etc.)

## Next Steps

- Implement Web Playback SDK integration
- Add playlist management UI
- Add track search for posts
- Add social features (share playlists, see friends' music)

## Resources

- [Spotify Web API Documentation](https://developer.spotify.com/documentation/web-api)
- [Web Playback SDK](https://developer.spotify.com/documentation/web-playback-sdk)
- [OAuth 2.0 Flow](https://developer.spotify.com/documentation/general/guides/authorization/code-flow/)


