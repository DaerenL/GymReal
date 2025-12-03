import { supabase } from './supabase'

export interface SpotifyConnection {
  userId: string
  spotifyUserId: string
  accessToken: string
  refreshToken: string
  tokenExpiresAt: string
  isActive: boolean
}

export interface SpotifyTrack {
  id: string
  name: string
  artists: Array<{ name: string }>
  album: {
    name: string
    images: Array<{ url: string }>
  }
  duration_ms: number
  uri: string
}

export interface SpotifyPlaylist {
  id: string
  name: string
  images: Array<{ url: string }>
  tracks: {
    total: number
  }
  owner: {
    display_name: string
  }
}

export interface CurrentlyPlaying {
  is_playing: boolean
  item: SpotifyTrack | null
  progress_ms: number
}

/**
 * Get Spotify connection for current user
 */
export async function getSpotifyConnection(
  userId: string
): Promise<SpotifyConnection | null> {
  try {
    const { data, error } = await supabase
      .from('spotify_connections')
      .select('*')
      .eq('userId', userId)
      .eq('isActive', true)
      .single()

    if (error || !data) return null

    return data as SpotifyConnection
  } catch (err) {
    console.error('Error getting Spotify connection:', err)
    return null
  }
}

/**
 * Get a valid access token, refreshing if necessary
 */
export async function getValidAccessToken(
  userId: string
): Promise<string | null> {
  try {
    // Check connection status first
    const response = await fetch(`/api/spotify/status?userId=${userId}`)
    const { connected } = await response.json()

    if (!connected) {
      return null
    }

    // Get connection to check expiry
    const connection = await getSpotifyConnection(userId)
    if (!connection) return null

    // Check if token needs refresh
    const expiresAt = new Date(connection.tokenExpiresAt)
    const now = new Date()
    const timeUntilExpiry = expiresAt.getTime() - now.getTime()
    const fiveMinutes = 5 * 60 * 1000 // 5 minutes in ms

    // If token expires within 5 minutes, refresh it
    if (timeUntilExpiry < fiveMinutes) {
      const refreshResponse = await fetch('/api/spotify/refresh-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      })

      if (!refreshResponse.ok) {
        console.error('Failed to refresh token')
        return null
      }

      const { accessToken } = await refreshResponse.json()
      return accessToken
    }

    return connection.accessToken
  } catch (err) {
    console.error('Error getting valid access token:', err)
    return null
  }
}

/**
 * Make an authenticated request to Spotify API
 */
async function spotifyApiRequest(
  userId: string,
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const accessToken = await getValidAccessToken(userId)
  
  if (!accessToken) {
    throw new Error('No valid access token')
  }

  return fetch(`https://api.spotify.com/v1${endpoint}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  })
}

/**
 * Get user's playlists
 */
export async function getUserPlaylists(
  userId: string,
  limit: number = 50
): Promise<SpotifyPlaylist[]> {
  try {
    const response = await spotifyApiRequest(
      userId,
      `/me/playlists?limit=${limit}`
    )

    if (!response.ok) {
      throw new Error('Failed to fetch playlists')
    }

    const data = await response.json()
    return data.items || []
  } catch (err) {
    console.error('Error fetching playlists:', err)
    return []
  }
}

/**
 * Get currently playing track
 */
export async function getCurrentlyPlaying(
  userId: string
): Promise<CurrentlyPlaying | null> {
  try {
    const response = await spotifyApiRequest(userId, '/me/player/currently-playing')

    if (response.status === 204) {
      // No content - nothing playing
      return {
        is_playing: false,
        item: null,
        progress_ms: 0,
      }
    }

    if (!response.ok) {
      throw new Error('Failed to fetch currently playing')
    }

    return await response.json()
  } catch (err) {
    console.error('Error fetching currently playing:', err)
    return null
  }
}

/**
 * Play a track or playlist
 */
export async function playTrack(
  userId: string,
  uri: string,
  contextUri?: string
): Promise<boolean> {
  try {
    // First, try to control playback via Spotify Web API.
    // NOTE: This requires Spotify Premium + an active device.
    const body: any = {}
    
    if (contextUri) {
      // Play a playlist/album
      body.context_uri = contextUri
      body.offset = { uri }
    } else {
      // Play a single track
      body.uris = [uri]
    }

    const response = await spotifyApiRequest(userId, '/me/player/play', {
      method: 'PUT',
      body: JSON.stringify(body),
    })

    if (response.ok) {
      return true
    }

    // If we get a 403 here, the most common causes are:
    // - The user does not have Spotify Premium
    // - There is no active Spotify device
    // As a graceful fallback, just open the playlist/track in Spotify.
    if (response.status === 403) {
      try {
        if (typeof window !== 'undefined') {
          let url: string | null = null

          // URIs look like: spotify:track:ID or spotify:playlist:ID
          if (contextUri && contextUri.startsWith('spotify:playlist:')) {
            const playlistId = contextUri.split(':')[2]
            url = `https://open.spotify.com/playlist/${playlistId}`
          } else if (uri.startsWith('spotify:track:')) {
            const trackId = uri.split(':')[2]
            url = `https://open.spotify.com/track/${trackId}`
          }

          // As a final fallback, open Spotify home
          if (!url) {
            url = 'https://open.spotify.com'
          }

          window.open(url, '_blank')
        }
      } catch (fallbackErr) {
        console.error('Error opening Spotify fallback URL:', fallbackErr)
      }
    }

    return false
  } catch (err) {
    console.error('Error playing track:', err)
    return false
  }
}

/**
 * Pause playback
 */
export async function pausePlayback(userId: string): Promise<boolean> {
  try {
    const response = await spotifyApiRequest(userId, '/me/player/pause', {
      method: 'PUT',
    })

    return response.ok
  } catch (err) {
    console.error('Error pausing playback:', err)
    return false
  }
}

/**
 * Resume playback
 */
export async function resumePlayback(userId: string): Promise<boolean> {
  try {
    const response = await spotifyApiRequest(userId, '/me/player/play', {
      method: 'PUT',
    })

    return response.ok
  } catch (err) {
    console.error('Error resuming playback:', err)
    return false
  }
}

/**
 * Skip to next track
 */
export async function skipToNext(userId: string): Promise<boolean> {
  try {
    const response = await spotifyApiRequest(userId, '/me/player/next', {
      method: 'POST',
    })

    return response.ok
  } catch (err) {
    console.error('Error skipping to next:', err)
    return false
  }
}

/**
 * Skip to previous track
 */
export async function skipToPrevious(userId: string): Promise<boolean> {
  try {
    const response = await spotifyApiRequest(userId, '/me/player/previous', {
      method: 'POST',
    })

    return response.ok
  } catch (err) {
    console.error('Error skipping to previous:', err)
    return false
  }
}

/**
 * Search for tracks
 */
export async function searchTracks(
  userId: string,
  query: string,
  limit: number = 20
): Promise<SpotifyTrack[]> {
  try {
    const response = await spotifyApiRequest(
      userId,
      `/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`
    )

    if (!response.ok) {
      throw new Error('Failed to search tracks')
    }

    const data = await response.json()
    return data.tracks?.items || []
  } catch (err) {
    console.error('Error searching tracks:', err)
    return []
  }
}

/**
 * Disconnect Spotify account
 */
export async function disconnectSpotify(userId: string): Promise<boolean> {
  try {
    const response = await fetch('/api/spotify/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })

    return response.ok
  } catch (err) {
    console.error('Error disconnecting Spotify:', err)
    return false
  }
}

