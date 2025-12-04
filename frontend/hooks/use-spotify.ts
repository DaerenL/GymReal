'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { disconnectSpotify } from '@/lib/spotify'
import { useToast } from '@/hooks/use-toast'

export function useSpotify() {
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    async function checkConnection() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsConnected(false)
          setIsLoading(false)
          return
        }

        setUserId(user.id)

        console.log('Checking Spotify connection status for userId:', user.id.substring(0, 8) + '...')
        const response = await fetch(`/api/spotify/status?userId=${user.id}`)
        const data = await response.json()
        
        console.log('Spotify status response:', data)
        setIsConnected(data.connected || false)
      } catch (err) {
        console.error('Error checking Spotify connection:', err)
        setIsConnected(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkConnection()

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkConnection()
    })

    // Listen for messages from the Spotify callback popup
    const handleMessage = (event: MessageEvent) => {
      // Verify origin for security
      if (event.origin !== window.location.origin) {
        return
      }

      if (event.data.type === 'SPOTIFY_AUTH_SUCCESS') {
        console.log('Spotify authentication successful')
        checkConnection()
        toast({
          title: 'Connected',
          description: 'Spotify account has been connected successfully',
        })
      } else if (event.data.type === 'SPOTIFY_AUTH_ERROR') {
        console.error('Spotify authentication error:', event.data.error)
        toast({
          title: 'Error',
          description: event.data.error || 'Failed to connect Spotify account',
          variant: 'destructive',
        })
      }
    }

    window.addEventListener('message', handleMessage)

    return () => {
      subscription.unsubscribe()
      window.removeEventListener('message', handleMessage)
    }
  }, [toast])

  const connect = () => {
    if (!userId) {
      toast({
        title: 'Error',
        description: 'Please log in to connect Spotify',
        variant: 'destructive',
      })
      return
    }
    
    console.log('Connecting to Spotify, userId:', userId)
    
    // Open popup window for Spotify authentication
    const width = 500
    const height = 700
    const left = (window.screen.width - width) / 2
    const top = (window.screen.height - height) / 2
    
    const connectUrl = `/api/auth/spotify/connect?userId=${userId}`
    console.log('Opening popup for:', connectUrl)
    
    const popup = window.open(
      connectUrl,
      'Spotify Auth',
      `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes,resizable=yes`
    )
    
    if (!popup) {
      toast({
        title: 'Error',
        description: 'Please allow popups to connect Spotify',
        variant: 'destructive',
      })
      return
    }
    
    // Check if popup is closed manually (cleanup handled by interval clearing itself)
    const checkClosed = setInterval(() => {
      if (popup.closed) {
        clearInterval(checkClosed)
        // User closed the popup, no need to show error as they may have cancelled intentionally
      }
    }, 500)
    
    // Cleanup interval after 10 minutes (max reasonable time for OAuth)
    setTimeout(() => {
      clearInterval(checkClosed)
    }, 10 * 60 * 1000)
  }

  const disconnect = async () => {
    if (!userId) return

    try {
      const success = await disconnectSpotify(userId)
      
      if (success) {
        setIsConnected(false)
        toast({
          title: 'Disconnected',
          description: 'Spotify account has been disconnected',
        })
      } else {
        toast({
          title: 'Error',
          description: 'Failed to disconnect Spotify account',
          variant: 'destructive',
        })
      }
    } catch (err) {
      console.error('Error disconnecting Spotify:', err)
      toast({
        title: 'Error',
        description: 'Failed to disconnect Spotify account',
        variant: 'destructive',
      })
    }
  }

  return {
    isConnected,
    isLoading,
    userId,
    connect,
    disconnect,
  }
}

