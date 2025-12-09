'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  getCurrentlyPlaying,
  playTrack,
  pausePlayback,
  resumePlayback,
  skipToNext,
  skipToPrevious,
  type CurrentlyPlaying,
  type SpotifyTrack,
} from '@/lib/spotify'
import { useToast } from '@/hooks/use-toast'

interface UseSpotifyPlayerOptions {
  userId: string | null
  autoRefresh?: boolean
  refreshInterval?: number
}

export function useSpotifyPlayer({
  userId,
  autoRefresh = true,
  refreshInterval = 2000, // 2 seconds
}: UseSpotifyPlayerOptions) {
  const [currentlyPlaying, setCurrentlyPlaying] = useState<CurrentlyPlaying | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const refreshCurrentlyPlaying = useCallback(async () => {
    if (!userId) {
      setCurrentlyPlaying(null)
      return
    }

    try {
      const playing = await getCurrentlyPlaying(userId)
      setCurrentlyPlaying(playing)
      setError(null)
    } catch (err) {
      console.error('Error refreshing currently playing:', err)
      setError('Failed to get playback status')
    }
  }, [userId])

  useEffect(() => {
    if (!userId || !autoRefresh) return

    // Initial load
    refreshCurrentlyPlaying()

    // Set up interval for auto-refresh
    const interval = setInterval(refreshCurrentlyPlaying, refreshInterval)

    return () => clearInterval(interval)
  }, [userId, autoRefresh, refreshInterval, refreshCurrentlyPlaying])

  const play = useCallback(async (uri: string, contextUri?: string) => {
    if (!userId) {
      toast({
        title: 'Not connected',
        description: 'Please connect your Spotify account first',
        variant: 'destructive',
      })
      return false
    }

    setIsLoading(true)
    try {
      const success = await playTrack(userId, uri, contextUri)
      if (success) {
        // Refresh after a short delay to get updated state
        setTimeout(refreshCurrentlyPlaying, 500)
        return true
      } else {
        toast({
          title: 'Playback failed',
          description: 'Could not start playback. Make sure Spotify is open on a device.',
          variant: 'destructive',
        })
        return false
      }
    } catch (err) {
      console.error('Error playing track:', err)
      toast({
        title: 'Error',
        description: 'Failed to play track',
        variant: 'destructive',
      })
      return false
    } finally {
      setIsLoading(false)
    }
  }, [userId, refreshCurrentlyPlaying, toast])

  const pause = useCallback(async () => {
    if (!userId) return false

    setIsLoading(true)
    try {
      const success = await pausePlayback(userId)
      if (success) {
        setTimeout(refreshCurrentlyPlaying, 500)
        return true
      }
      return false
    } catch (err) {
      console.error('Error pausing playback:', err)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [userId, refreshCurrentlyPlaying])

  const resume = useCallback(async () => {
    if (!userId) return false

    setIsLoading(true)
    try {
      const success = await resumePlayback(userId)
      if (success) {
        setTimeout(refreshCurrentlyPlaying, 500)
        return true
      }
      return false
    } catch (err) {
      console.error('Error resuming playback:', err)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [userId, refreshCurrentlyPlaying])

  const togglePlayPause = useCallback(async () => {
    if (!currentlyPlaying) return false

    if (currentlyPlaying.is_playing) {
      return await pause()
    } else {
      return await resume()
    }
  }, [currentlyPlaying, pause, resume])

  const next = useCallback(async () => {
    if (!userId) return false

    setIsLoading(true)
    try {
      const success = await skipToNext(userId)
      if (success) {
        setTimeout(refreshCurrentlyPlaying, 500)
        return true
      }
      return false
    } catch (err) {
      console.error('Error skipping to next:', err)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [userId, refreshCurrentlyPlaying])

  const previous = useCallback(async () => {
    if (!userId) return false

    setIsLoading(true)
    try {
      const success = await skipToPrevious(userId)
      if (success) {
        setTimeout(refreshCurrentlyPlaying, 500)
        return true
      }
      return false
    } catch (err) {
      console.error('Error skipping to previous:', err)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [userId, refreshCurrentlyPlaying])

  return {
    currentlyPlaying,
    isLoading,
    error,
    play,
    pause,
    resume,
    togglePlayPause,
    next,
    previous,
    refresh: refreshCurrentlyPlaying,
  }
}


