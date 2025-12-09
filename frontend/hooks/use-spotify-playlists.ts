'use client'

import { useState, useEffect, useCallback } from 'react'
import { getUserPlaylists, type SpotifyPlaylist } from '@/lib/spotify'
import { useToast } from '@/hooks/use-toast'

export function useSpotifyPlaylists(userId: string | null) {
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const fetchPlaylists = useCallback(async () => {
    if (!userId) {
      setPlaylists([])
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const fetchedPlaylists = await getUserPlaylists(userId)
      setPlaylists(fetchedPlaylists)
    } catch (err) {
      console.error('Error fetching playlists:', err)
      setError('Failed to load playlists')
      toast({
        title: 'Error',
        description: 'Failed to load Spotify playlists',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }, [userId, toast])

  useEffect(() => {
    fetchPlaylists()
  }, [fetchPlaylists])

  return {
    playlists,
    isLoading,
    error,
    refresh: fetchPlaylists,
  }
}


